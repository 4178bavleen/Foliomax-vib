// src/controllers/profileController.js
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");
const prisma = new PrismaClient();

const validatePasswordStrength = (password) =>
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(password);

// ================== GET PROFILE ==================
exports.getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        profileImage: true,
      }
    });

    return res.json({ ok: true, user });

  } catch (err) {
    console.error("GET PROFILE:", err);
    return res.status(500).json({ ok: false, error: "Server error" });
  }
};

// ================== UPDATE PROFILE ==================
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, password } = req.body;

    const data = { name, phone };

    if (password && password.trim() !== "") {
      if (!validatePasswordStrength(password))
        return res.status(400).json({ ok: false, error: "Weak password format" });

      data.passwordHash = await bcrypt.hash(password, 10);
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data,
    });

    return res.json({ ok: true, message: "Profile updated" });

  } catch (err) {
    console.error("UPDATE PROFILE:", err);
    return res.status(500).json({ ok: false, error: "Server error" });
  }
};

// ================== CHANGE / RESET PASSWORD ==================
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        ok: false,
        error: "Current password and new password are required",
      });
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        ok: false,
        error: "New password and confirm password do not match",
      });
    }

    if (!validatePasswordStrength(newPassword)) {
      return res.status(400).json({
        ok: false,
        error:
          "Password must be at least 8 characters and include uppercase, lowercase, number, and symbol",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        passwordHash: true,
      },
    });

    if (!user) {
      return res.status(404).json({ ok: false, error: "User not found" });
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      return res.status(400).json({
        ok: false,
        error: "Current password is incorrect",
      });
    }

    const isSameAsOld = await bcrypt.compare(newPassword, user.passwordHash);
    if (isSameAsOld) {
      return res.status(400).json({
        ok: false,
        error: "New password must be different from your current password",
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        refreshToken: null,
      },
    });

    return res.json({
      ok: true,
      message: "Password reset successfully",
    });
  } catch (err) {
    console.error("CHANGE PASSWORD:", err);
    return res.status(500).json({ ok: false, error: "Server error" });
  }
};

// ================== UPLOAD PROFILE IMAGE ==================
exports.uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ ok: false, error: "No image uploaded" });

    // Local storage path
    const imgPath = `/uploads/profile/${req.file.filename}`;

    await prisma.user.update({
      where: { id: req.user.id },
      data: { profileImage: imgPath },
    });

    return res.json({ ok: true, message: "Profile image updated", url: imgPath });

  } catch (err) {
    console.error("UPLOAD IMAGE:", err);
    return res.status(500).json({ ok: false, error: "Server error" });
  }
};
