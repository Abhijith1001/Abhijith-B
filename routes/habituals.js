const express = require('express');
const mongoose = require('mongoose');
const { Habitual } = require('../models/habitual');

const router = express.Router();

function isValidObjectId(id) {
    return mongoose.Types.ObjectId.isValid(id);
}

function parseBoolean(value, defaultValue = false) {
    if (value === undefined) return defaultValue;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
        return ['true', '1', 'yes', 'y', 'on'].includes(value.toLowerCase());
    }
    return defaultValue;
}

function parsePagination(query) {
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;
    return { page, limit, skip };
}

function buildListFilter(query) {
    const includeDeleted = parseBoolean(query.includeDeleted, false);
    const filter = includeDeleted ? {} : { isDeleted: false };

    if (query.q && String(query.q).trim().length > 0) {
        const q = String(query.q).trim();
        filter.$or = [
            { name: { $regex: q, $options: 'i' } },
            { alias: { $regex: q, $options: 'i' } },
            { adharNo: { $regex: q, $options: 'i' } },
            { contactNo: { $regex: q, $options: 'i' } },
            { address: { $regex: q, $options: 'i' } }
        ];
    }

    return filter;
}

// List
router.get('/', async (req, res, next) => {
    try {
        const { page, limit, skip } = parsePagination(req.query);
        const filter = buildListFilter(req.query);
        const sortBy = ['createdAt', 'updatedAt', 'name', 'age'].includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
        const sortOrder = (String(req.query.order || 'desc').toLowerCase() === 'asc') ? 1 : -1;

        const [total, data] = await Promise.all([
            Habitual.countDocuments(filter),
            Habitual.find(filter)
                .sort({ [sortBy]: sortOrder })
                .skip(skip)
                .limit(limit)
                .lean()
        ]);

        res.json({ page, limit, total, totalPages: Math.ceil(total / limit), data });
    } catch (err) {
        next(err);
    }
});

// Add
router.post('/', async (req, res, next) => {
    try {
        const payload = { ...req.body };
        delete payload._id;
        delete payload.isDeleted;
        delete payload.deletedAt;

        const doc = new Habitual(payload);
        await doc.save();
        res.status(201).json(doc);
    } catch (err) {
        if (err.name === 'ValidationError') {
            err.status = 400;
        }
        next(err);
    }
});

// View
router.get('/:id', async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid id' });
        }

        const includeDeleted = parseBoolean(req.query.includeDeleted, false);
        const filter = { _id: id };
        if (!includeDeleted) filter.isDeleted = false;

        const doc = await Habitual.findOne(filter).lean();
        if (!doc) {
            return res.status(404).json({ message: 'Habitual not found' });
        }
        res.json(doc);
    } catch (err) {
        next(err);
    }
});

// Edit (PUT replaces, PATCH updates)
async function updateHabitual(req, res, next) {
    try {
        const { id } = req.params;
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid id' });
        }

        const payload = { ...req.body };
        delete payload._id;
        delete payload.isDeleted;
        delete payload.deletedAt;

        const updated = await Habitual.findOneAndUpdate(
            { _id: id, isDeleted: false },
            payload,
            { new: true, runValidators: true }
        );

        if (!updated) {
            return res.status(404).json({ message: 'Habitual not found or has been deleted' });
        }

        res.json(updated);
    } catch (err) {
        if (['ValidationError', 'CastError'].includes(err.name)) {
            err.status = 400;
        }
        next(err);
    }
}

router.put('/:id', updateHabitual);
router.patch('/:id', updateHabitual);

// Soft delete
router.delete('/:id', async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid id' });
        }

        const existing = await Habitual.findById(id).lean();
        if (!existing) {
            return res.status(404).json({ message: 'Habitual not found' });
        }

        if (existing.isDeleted) {
            return res.status(200).json({ message: 'Already deleted', data: existing });
        }

        const deleted = await Habitual.findByIdAndUpdate(
            id,
            { isDeleted: true, deletedAt: new Date() },
            { new: true }
        ).lean();

        res.json({ message: 'Soft deleted', data: deleted });
    } catch (err) {
        next(err);
    }
});

module.exports = router;