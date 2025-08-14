const mongoose = require('mongoose');

const habitualSchema = new mongoose.Schema({
    offences: [{
        or: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'offenseRecord'
        },
        orYear: Number,
        arestee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'aresteePool'
        }
    }],
    name: String,
    alias: String,
    age: Number,
    adharNo: String,
    identificationMark: String,
    sex: String,
    address: String,
    fathersName: String,
    occupation: String,
    threatLevel: String,
    activityLevel: String,
    idproofs: [{
        idType: String,
        idNumber: String,
        image: String
    }],
    height: Number,
    complexion: String,
    contactNo: String,
    phone: [{
        mobile: String
    }],
    dob: Date,
    familyDetails: {
        father: String,
        mother: String,
        wife: String,
        children: [{ name: String }],
        siblings: [{ name: String }]
    },
    vehicleOwned: [{
        regno: String,
        model: String,              //Year
        brand: String,
        color: String
    }],
    gun: [{
        gunno: String,
        guntype: String
    }],
    prominentIdentificationMarks: [{
        marktype: String,
        details: String
    }],
    Expertise: [String],                      //from a dropdown
    CrimeHistoryPoliceAccused: String,
    signature: String,
    habits: [String],
    face: String,
    hair: String,
    bodybuild: String,
    eyes: String,
    image: [{
        filetype: String,
        path: String
    }],
    leftThumb: String,
    // Soft delete fields
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = {
    Habitual: mongoose.model('Habitual', habitualSchema)
};