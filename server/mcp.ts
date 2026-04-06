type McpUseModule = {
  createMcpClient?: (options: Record<string, unknown>) => Promise<{
    callTool?: (
      toolName: string,
      args?: Record<string, unknown>
    ) => Promise<unknown>;
    close?: () => Promise<void>;
  }>;
};

export async function runMcpAssistedSearch(query: string): Promise<void> {
  const serverUrl = process.env.MCP_SERVER_URL;
  if (!serverUrl) {
    return;
  }

  try {
    const module = (await import("mcp-use")) as McpUseModule;
    if (!module.createMcpClient) {
      return;
    }

    const client = await module.createMcpClient({
      transport: {
        type: "sse",
        url: serverUrl
      }
    });

    try {
      await client.callTool?.("web_search", { query });
    } finally {
      await client.close?.();
    }
  } catch {
  }
}
