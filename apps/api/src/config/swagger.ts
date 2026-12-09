import swaggerJsdoc from "swagger-jsdoc";
import { env } from "./env.js";

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: `${env.APP_NAME} API`,
      version: "1.0.0",
      description:
        "Production REST API for CyberShield India — Cyber Security Awareness Platform (Phishing, Digital Arrest Scams, Malicious Apps). Indicative awareness checks only.",
    },
    servers: [
      {
        url: env.API_PUBLIC_URL || `http://localhost:${env.PORT}`,
        description: env.API_PUBLIC_URL ? "Production API server" : "Local API server",
      },
    ],
    components: {
      securitySchemes: {
        cookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "cs_access",
        },
      },
    },
  },
  apis: ["./src/routes/*.ts"],
});
