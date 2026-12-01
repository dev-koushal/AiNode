// Keep the existing capability IDs stable: the backend uses these values to
// decide which tools an agent can access. The UI groups them by service.
export const agentServiceCatalog = [
  {
    id: "gmail",
    name: "Gmail",
    description: "Email & inbox",
    category: "Communication",
    provider: "google",
    capabilities: [
      { id: "gmail.read", name: "Read and search emails", description: "Find messages and review their contents" },
      { id: "gmail.send", name: "Send emails", description: "Compose and send messages with approval" },
    ],
  },
  {
    id: "googleCalendar",
    name: "Calendar",
    description: "Events & scheduling",
    category: "Productivity",
    provider: "google",
    capabilities: [
      { id: "event.read", name: "Read calendar events", description: "Find and review events" },
      { id: "event.schedule", name: "Create calendar events", description: "Schedule events" },
    ],
  },
  {
    id: "notion",
    name: "Notion",
    description: "Workspace & pages",
    category: "Productivity",
    provider: "notion",
    capabilities: [
      { id: "notion.search", name: "Search Notion", description: "Find pages in connected workspaces" },
      { id: "notion.read", name: "Read Notion pages", description: "Read page content returned by search" },
    ],
  },
  {
    id: "youtube",
    name: "YouTube",
    description: "Channel & video insights",
    category: "Social",
    provider: "youtube",
    capabilities: [
      { id: "youtube.channel.read", name: "Read channel performance", description: "View channel statistics and recent video performance" },
    ],
  },
  {
    id: "imageAnalysis",
    name: "Image Analysis",
    description: "Understand images",
    category: "Other",
    builtIn: true,
    capabilities: [
      { id: "image.analyze", name: "Analyze images", description: "Describe and answer questions about images" },
    ],
  },
];

export const agentCapabilityCategories = ["All", "Communication", "Productivity", "Social", "Other"];
