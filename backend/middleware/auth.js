const jwt = require("jsonwebtoken")

module.exports.isAuthenticated = async (req, res, next) => {
    const token = req?.headers?.authorization?.split(" ")[1]
    if (!token) {
        return res.status(401).json({ message: "Unauthorized" })
    }

    if (jwt.verify(token, process.env.JWT_SECRET)) {
        const currentLoggedinUser = jwt.decode(token)
        req.user = currentLoggedinUser
        next()
    }
}