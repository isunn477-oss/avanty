import { handleMfaEnrollVerify } from "../../../../src/server/auth/handlers.js";
import { createVercelNodeHandler } from "../../../../src/server/http/vercel-node.js";

export default createVercelNodeHandler(handleMfaEnrollVerify);
