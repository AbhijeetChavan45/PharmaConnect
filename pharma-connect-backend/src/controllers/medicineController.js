const Medicine = require('../models/Medicine');

// @desc    Search medicines with Pagination, Sorting & Filtering
exports.searchMedicines = async (req, res) => {
  try {
    let query;
    const reqQuery = { ...req.query };

    // Fields to exclude from direct filtering
    const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
    removeFields.forEach(param => delete reqQuery[param]);

    let queryStr = JSON.stringify(reqQuery);
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

    // Base query
    query = Medicine.find(JSON.parse(queryStr));

    // Search functionality
    if (req.query.search) {
      query = Medicine.find({
        $or: [
          { name: { $regex: req.query.search, $options: 'i' } },
          { genericName: { $regex: req.query.search, $options: 'i' } },
          { brand: { $regex: req.query.search, $options: 'i' } }
        ]
      });
    }

    // Select Fields
    if (req.query.select) {
      const fields = req.query.select.split(',').join(' ');
      query = query.select(fields);
    }

    // Sort
    if (req.query.sort) {
      const sortBy = req.query.sort.split(',').join(' ');
      query = query.sort(sortBy);
    } else {
      query = query.sort('-createdAt');
    }

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    const total = await Medicine.countDocuments(JSON.parse(queryStr));

    query = query.skip(startIndex).limit(limit);

    const medicines = await query.populate('pharmacyId', 'name email');

    res.status(200).json({
      success: true,
      message: 'Medicines retrieved',
      data: {
        count: medicines.length,
        total,
        pagination: {
            page,
            limit,
            pages: Math.ceil(total / limit)
        },
        medicines
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.checkAvailability = async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ success: false, message: 'Not found' });
    res.status(200).json({
      success: true,
      message: 'Checked',
      data: { id: medicine._id, name: medicine.name, stock: medicine.stock, status: medicine.status, isAvailable: medicine.stock > 0 }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addMedicine = async (req, res) => {
  try {
    req.body.pharmacyId = req.user.id;
    const medicine = await Medicine.create(req.body);
    res.status(201).json({ success: true, message: 'Added', data: medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateMedicine = async (req, res) => {
  try {
    let medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ success: false, message: 'Not found' });
    if (medicine.pharmacyId.toString() !== req.user.id && req.user.role !== 'admin') return res.status(401).json({ success: false, message: 'Unauthorized' });
    medicine = await Medicine.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.status(200).json({ success: true, message: 'Updated', data: medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ success: false, message: 'Not found' });
    if (medicine.pharmacyId.toString() !== req.user.id && req.user.role !== 'admin') return res.status(401).json({ success: false, message: 'Unauthorized' });
    await medicine.deleteOne();
    res.status(200).json({ success: true, message: 'Deleted', data: {} });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
