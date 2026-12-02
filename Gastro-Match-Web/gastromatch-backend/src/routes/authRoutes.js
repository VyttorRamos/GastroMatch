const router = require("express").Router();
const { register, login, me, updateProfile, deleteAccount } = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticate, me);
router.put("/profile", authenticate, updateProfile);
router.delete("/account", authenticate, deleteAccount);

module.exports = router;