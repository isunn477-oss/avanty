import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stdout } from "node:process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const specPath = resolve(root, "openapi.json");
const authRouterPath = resolve(root, "api/v1/auth.ts");

function fail(message) {
  throw new Error(`OpenAPI contract check failed: ${message}`);
}

const [rawSpec, authRouter] = await Promise.all([
  readFile(specPath, "utf8"),
  readFile(authRouterPath, "utf8"),
]);

let spec;
try {
  spec = JSON.parse(rawSpec);
} catch (error) {
  const message = error instanceof Error ? error.message : "parse error";
  fail(`openapi.json is not valid JSON: ${message}`);
}

if (spec.openapi !== "3.1.0") fail("openapi must be 3.1.0");
if (!spec.info?.title || !spec.info?.version) {
  fail("info.title and info.version are required");
}
if (!spec.paths || typeof spec.paths !== "object") {
  fail("paths must be an object");
}

const declaredAuthRoutes = new Set(
  [...authRouter.matchAll(/^\s*"(\/api\/v1\/auth\/[^"]+)":\s*handle\w+,?$/gm)].map(
    (match) => match[1],
  ),
);

if (declaredAuthRoutes.size === 0) {
  fail("could not read the authentication router route table");
}

const expectedMethods = new Map([
  ["/api/v1/health", ["get", "head"]],
  ["/api/v1/content", ["get", "post", "put"]],
  ["/api/v1/profile", ["get", "patch"]],
  ["/api/v1/search", ["get"]],
  ["/api/v1/notifications", ["get", "patch"]],
  ["/api/v1/uploads", ["get", "post"]],
  ["/api/v1/commerce", ["get", "post", "delete"]],
  ["/api/v1/checkout", ["post"]],
  ["/api/v1/webhooks/mercado-pago", ["post"]],
  ["/api/v1/privacy", ["get", "post"]],
  ["/api/v1/admin/audit", ["get"]],
  ["/api/v1/admin/orders", ["get"]],
  ["/api/v1/notifications", ["get", "patch"]],
  ...[...declaredAuthRoutes].map((route) => {
    const isReadOnly =
      route.endsWith("/session") ||
      route.endsWith("/oauth/start") ||
      route.endsWith("/oauth/callback") ||
      route.endsWith("/mfa/factors");

    return [route, isReadOnly ? ["get"] : ["post"]];
  }),
]);

const documentedPaths = Object.keys(spec.paths);
for (const route of expectedMethods.keys()) {
  if (!Object.hasOwn(spec.paths, route)) fail(`missing path: ${route}`);
}
for (const route of documentedPaths) {
  if (!expectedMethods.has(route)) {
    fail(`undocumented implementation path or stale path: ${route}`);
  }
}

const allowedMethods = new Set([
  "get",
  "head",
  "post",
  "put",
  "patch",
  "delete",
  "options",
  "trace",
]);
const operationIds = new Set();
let operationCount = 0;

for (const [route, item] of Object.entries(spec.paths)) {
  const implemented = new Set(expectedMethods.get(route));

  for (const method of Object.keys(item)) {
    if (!allowedMethods.has(method)) continue;
    if (!implemented.has(method)) {
      fail(`${method.toUpperCase()} is documented but not implemented for ${route}`);
    }

    implemented.delete(method);
    const operation = item[method];
    if (!operation.operationId || !operation.summary) {
      fail(`${method.toUpperCase()} ${route} needs operationId and summary`);
    }
    if (operationIds.has(operation.operationId)) {
      fail(`duplicate operationId: ${operation.operationId}`);
    }
    operationIds.add(operation.operationId);

    if (!operation.responses || Object.keys(operation.responses).length === 0) {
      fail(`${method.toUpperCase()} ${route} has no responses`);
    }
    const hasSuccess = Object.keys(operation.responses).some((status) => /^[23]/.test(status));
    if (!hasSuccess) {
      fail(`${method.toUpperCase()} ${route} has no successful/redirect response`);
    }

    operationCount += 1;
  }

  if (implemented.size > 0) {
    fail(`missing documented methods for ${route}: ${[...implemented].join(", ")}`);
  }
}

function resolveReference(reference) {
  if (!reference.startsWith("#/")) {
    fail(`external reference is not allowed in this contract: ${reference}`);
  }

  const value = reference
    .slice(2)
    .split("/")
    .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"))
    .reduce((current, key) => current?.[key], spec);

  if (value === undefined) fail(`unresolved reference: ${reference}`);
}

function inspect(value) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const child of value) inspect(child);
    return;
  }

  if (typeof value.$ref === "string") resolveReference(value.$ref);
  for (const child of Object.values(value)) inspect(child);
}

inspect(spec);

if (!spec.components?.securitySchemes?.sessionCookie) {
  fail("sessionCookie security scheme is required");
}
if (!spec.components?.schemas?.Problem) fail("Problem schema is required");

stdout.write(
  `AVANTY_OPENAPI=OK paths=${documentedPaths.length} operations=${operationCount} authRoutes=${declaredAuthRoutes.size}\n`,
);
