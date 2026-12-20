import bcrypt from "bcrypt";
import store, { saveStore } from "../config/store.js";
import { signToken } from "../middleware/auth.js";
import { loginSchema, registerSchema } from "../utils/validation.js";

const SALT_ROUNDS = 10;

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.errors[0]?.message || "Invalid registration details.",
      });
    }

    const { name, email, password } = parsed.data;

    if (store.usersByEmail[email]) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const id = store.sequences.users++;
    const userRecord = {
      id,
      name,
      email,
      password_hash: passwordHash,
      created_at: new Date().toISOString(),
    };

    store.users[id] = userRecord;
    store.usersByEmail[email] = id;
    saveStore();

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      created_at: userRecord.created_at,
    };
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.errors[0]?.message || "Invalid login credentials.",
      });
    }

    const { email, password } = parsed.data;
    const userId = store.usersByEmail[email];
    const userRow = userId ? store.users[userId] : null;

    if (!userRow) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const isValid = await bcrypt.compare(password, userRow.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      created_at: userRow.created_at,
    };
    const token = signToken(user);

    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const userRow = store.users[req.user.id];
    if (!userRow) {
      return res.status(404).json({ error: "User not found." });
    }
    return res.json({
      user: {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        created_at: userRow.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}
