const checkRole = (role) => (req, res, next) => {
  console.log("CHECK ROLE:", req.user?.role);
  if (!req.user || req.user.role !== role) {
    console.log("ROLE CHECK FAILED");
    return res.status(403).json({ message: `Access denied : ${role} only` });
  }
  console.log("ROLE CHECK PASSED");
  next();
};

module.exports = checkRole;

// checkRole("admin")();
