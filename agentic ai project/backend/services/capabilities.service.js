import IntegrationConnection from "../models/integration.model.js";

const SERVICE_DEFINITIONS = {
  gmail: { provider: "google", service: "gmail" },
  googleCalendar: { provider: "google", service: "google_calendar" },
  instagram: { provider: "instagram", service: "instagram" },
  github: { provider: "github", service: "github" },
  notion: { provider: "notion", service: "notion" },
};

export const getConnectedServiceIds = async (userId) => {
  const connections = await IntegrationConnection.find({
    userId,
    status: "connected",
  }).select("provider services");

  return Object.entries(SERVICE_DEFINITIONS)
    .filter(([, definition]) => connections.some(
      (connection) => connection.provider === definition.provider &&
        connection.services.includes(definition.service)
    ))
    .map(([serviceId]) => serviceId);
};

export const validateSelectedServices = async (userId, selectedServices) => {
  if (!Array.isArray(selectedServices) || selectedServices.length > 20) {
    throw new Error("selectedServices must be an array of connected service IDs.");
  }

  const uniqueServices = [...new Set(selectedServices)];
  const supported = new Set(Object.keys(SERVICE_DEFINITIONS));
  if (uniqueServices.some((serviceId) => typeof serviceId !== "string" || !supported.has(serviceId))) {
    throw new Error("One or more selected services are not supported.");
  }

  const connectedServices = new Set(await getConnectedServiceIds(userId));
  const unavailable = uniqueServices.filter((serviceId) => !connectedServices.has(serviceId));
  if (unavailable.length) {
    throw new Error(`Connect ${unavailable.join(", ")} before selecting it for chat.`);
  }

  return uniqueServices;
};
