const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token não informado." });
  }

  let session;
  try {
    session = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Token inválido ou expirado." });
  }

  if (!Number.isInteger(session?.id) || session.id <= 0 || session.id > 2147483647) {
    return res.status(401).json({ message: "Sessão inválida." });
  }

  try {
    const account = await prisma.user.findUnique({
      where: { id: session.id },
      select: { passwordHash: true, role: true }
    });
    if (!account || account.passwordHash === "DELETED") {
      return res.status(401).json({ message: "Conta indisponível." });
    }
    req.user = { ...session, role: account.role };
  } catch (error) {
    return next(error);
  }
  return next();
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Acesso não autorizado." });
    }
    next();
  };
}

module.exports = { authenticate, authorize };