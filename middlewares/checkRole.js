const checkRole = (role) => (req, res, next) => {
  if (!req.user || req.user.role !== role) {
    res.status(403).json({ message: `Access denied : ${role} only` });
  }

  next();
};

module.exports = checkRole;

// checkRole("admin")();
