import type { FastifyRequest } from "fastify";
declare module "@fastify/jwt" { interface FastifyJWT { payload: { adminId: string; role: "admin" | "editor" }; user: { adminId: string; role: "admin" | "editor" } } }

export async function adminAuth(request: FastifyRequest) {
  await request.jwtVerify();
}
export function requireAdmin(request: FastifyRequest) {
  if (request.user.role !== "admin") throw Object.assign(new Error("Admin role required"), { statusCode: 403 });
}
