const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../models");

const Penulis = db.Penulis;

async function register(req, res) {
    const { nama, email, password } = req.body || {};

    if (
        typeof nama !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        !nama.trim() ||
        !email.trim() ||
        !password
    ) {
        return res.status(400).json({
            message: "Nama, email, dan password wajib diisi."
        });
    }

    try {
        const existingPenulis = await Penulis.findOne({
            where: { email }
        });

        if (existingPenulis) {
            return res.status(409).json({
                message: "Email sudah terdaftar."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const penulis = await Penulis.create({
            nama: nama.trim(),
            email: email.trim(),
            password: hashedPassword
        });

        return res.status(201).json({
            message: "Registrasi berhasil.",
            data: {
                id: penulis.id,
                nama: penulis.nama,
                email: penulis.email
            }
        });
    } catch (error) {
        if (error.name === "SequelizeUniqueConstraintError") {
            return res.status(409).json({
                message: "Email sudah terdaftar."
            });
        }

        return res.status(500).json({
            message: error.message
        });
    }
}

async function login(req, res) {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
        return res.status(400).json({
            message: "Email dan password wajib diisi."
        });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            message: "JWT_SECRET belum dikonfigurasi."
        });
    }

    try {
        const penulis = await Penulis.findOne({
            where: { email: email.trim() }
        });

        if (!penulis || !(await bcrypt.compare(password, penulis.password))) {
            return res.status(401).json({
                message: "Email atau password salah."
            });
        }

        const token = jwt.sign(
            { id: penulis.id, email: penulis.email },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.status(200).json({
            message: "Login berhasil.",
            token
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
}

module.exports = {
    register,
    login
};
