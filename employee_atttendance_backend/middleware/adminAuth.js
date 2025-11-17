const authenticateToken = require('./auth')

const requireAdmin = (req, res, next) => {
    authenticateToken(req, res, () => {
        // Get user info from database to check role
        const EmpModel = require('../models/employe')
        EmpModel.findById(req.user.userId).select('role').then(user => {
            if (!user || user.role !== 'admin') {
                return res.json({ "status": "error", "message": "Admin access required" })
            }
            next()
        }).catch(err => {
            return res.json({ "status": "error", "message": "Error verifying admin role" })
        })
    })
}

module.exports = requireAdmin
