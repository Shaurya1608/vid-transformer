const superadmin = (req, res, next) => {
  if (req.user && req.user.role === 'SUPERADMIN') {
    next();
  } else {
    res.status(403).json({ message: 'Forbidden: Superadmin access required' });
  }
};

module.exports = { superadmin };
