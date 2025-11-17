const Jsonwebtoken = require("jsonwebtoken")

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization']
    const token = authHeader && authHeader.split(' ')[1]

    if (!token) {
        return res.json({ "status": "error", "message": "Access token required" })
    }

    Jsonwebtoken.verify(token, "your_jwt_secret_key", (err, user) => {
        if (err) {
            return res.json({ "status": "error", "message": "Invalid token" })
        }
        req.user = user
        next()
    })
}

module.exports = authenticateToken
