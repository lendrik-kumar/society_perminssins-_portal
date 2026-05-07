const authService = require('../services/authService')

async function register(req, res) {
  try {
    if (req.body?.role && req.body.role !== 'member') {
      return res.status(403).json({ error: 'Public registration cannot assign privileged roles' })
    }

    const result = await authService.registerMember(req.body)
    return res.status(201).json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

async function login(req, res) {
  try {
    const result = await authService.loginMember(req.body)
    if (!result) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }
    return res.json(result)
  } catch (error) {
    return res.status(500).json({ error: error.message })
  }
}

async function createUserByAdmin(req, res) {
  try {
    const result = await authService.createMemberByAdmin(req.body)
    return res.status(201).json(result)
  } catch (error) {
    return res.status(400).json({ error: error.message })
  }
}

module.exports = {
  register,
  login,
  createUserByAdmin,
}
