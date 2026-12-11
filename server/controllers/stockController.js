import Batch from '../models/Batch.js';
import StockMovement from '../models/StockMovement.js';
import ActivityLog from '../models/ActivityLog.js';

export const handleStock = async (req, res) => {
  try {
    const { batchId, type, quantity, reason } = req.body;
    
    // 1. Check karein ki quantity sahi bheji gayi hai ya nahi
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      return res.status(400).json({ message: 'Quantity must be a valid number greater than 0' });
    }

    const batch = await Batch.findById(batchId).populate('product');

    // 2. Agar batch nahi mila
    if (!batch) {
      return res.status(404).json({ message: 'Batch not found. It may have been deleted.' });
    }

    // 🚨 3. SABSE BADA FIX: Agar product delete ho chuka hai (Null check)
    if (!batch.product) {
      return res.status(404).json({ message: 'The product associated with this batch was deleted.' });
    }

    // 4. Stock Check (Type ko lowercase mein compare karein)
    const actionType = type.toLowerCase(); // 'IN' ya 'OUT' ko 'in' ya 'out' banayega
    
    if (actionType === 'out' && batch.quantity < qty) {
      return res.status(400).json({ message: `Not enough stock! Only ${batch.quantity} available.` });
    }

    // 5. Stock Update
    if (actionType === 'in') {
      batch.quantity += qty;
    } else if (actionType === 'out') {
      batch.quantity -= qty;
      if (batch.quantity === 0) batch.status = 'depleted';
    } else {
      return res.status(400).json({ message: 'Invalid stock type. Must be "in" or "out".' });
    }
    
    await batch.save();

    // 6. Log create karein
    await StockMovement.create({
      product: batch.product._id,
      batch: batch._id,
      type: actionType, 
      quantity: qty, 
      reason,
      user: req.user._id
    });

    await ActivityLog.create({
      user: req.user._id,
      action: actionType === 'in' ? 'Stock In' : 'Stock Out',
      details: `${actionType === 'in' ? 'Added' : 'Removed'} ${qty} units of ${batch.product.name} (${reason})`
    });

    res.json({ message: `Stock ${actionType === 'in' ? 'added' : 'removed'} successfully`, batch });

  } catch (error) {
    console.error("Stock Error:", error);
    res.status(500).json({ message: 'Internal server error while updating stock' });
  }
};

export const getMovements = async (req, res) => {
  try {
    const movements = await StockMovement.find().populate('product batch user').sort('-createdAt');
    res.json(movements);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching movements' });
  }
};