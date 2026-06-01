import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult, ReadResourceResult } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const DIST_DIR = import.meta.filename.endsWith(".ts")
  ? path.join(import.meta.dirname, "dist")
  : import.meta.dirname;

const DV_INSTANCE = process.env.DATAVERSE_INSTANCE_URL ?? `https://${process.env.DATAVERSE_ORG_DOMAIN}`;
const DV_TENANT   = process.env.TEAMS_APP_TENANT_ID ?? process.env.DATAVERSE_TENANT_ID ?? "";

async function getDataverseToken(): Promise<string> {
  const clientId     = process.env.DATAVERSE_MCP_CLIENT_ID;
  const clientSecret = process.env.DATAVERSE_MCP_CLIENT_SECRET;
  if (!clientId || !clientSecret)
    throw new Error("DATAVERSE_MCP_CLIENT_ID / DATAVERSE_MCP_CLIENT_SECRET not set.");
  const res = await fetch(
    `https://login.microsoftonline.com/${DV_TENANT}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        scope: `${DV_INSTANCE}/.default`,
      }).toString(),
    }
  );
  if (!res.ok) throw new Error(`Token request failed (${res.status}): ${await res.text()}`);
  return ((await res.json()) as any).access_token as string;
}

async function getDvEntitySetName(token: string, logicalName: string): Promise<string> {
  try {
    const res = await fetch(
      `${DV_INSTANCE}/api/data/v9.2/EntityDefinitions?$filter=LogicalName eq '${logicalName}'&$select=EntitySetName`,
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "OData-MaxVersion": "4.0", "OData-Version": "4.0" } }
    );
    if (res.ok) {
      const json = (await res.json()) as any;
      const name = json?.value?.[0]?.EntitySetName;
      if (name) return name as string;
    }
  } catch (_) {}
  return `${logicalName}s`;
}

const DASHBOARD_RESOURCE_URI = "ui://automotive-dashboard/mcp-app.html";
const ACCOUNTS_LIST_RESOURCE_URI = "ui://automotive-dashboard/accounts-list.html";
const CREATE_ACCOUNT_RESOURCE_URI = "ui://automotive-dashboard/create-account.html";
const VEHICLE_DIAGNOSTIC_RESOURCE_URI = "ui://automotive-dashboard/vehicle-dashboard.html";
const CUSTOMER_MAP_RESOURCE_URI = "ui://automotive-dashboard/customer-map.html";
const CUSTOMER_DASHBOARD_RESOURCE_URI = "ui://automotive-dashboard/customer-dashboard.html";

const ServiceCaseSchema = z.object({
  id: z.string().optional(),
  title: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  customer: z.string().optional(),
  vehicle: z.string().optional(),
  createdOn: z.string().optional(),
});

const WorkOrderStatusSchema = z.object({
  status: z.string(),
  count: z.number(),
});

const ActivityItemSchema = z.object({
  id: z.string().optional(),
  description: z.string(),
  date: z.string().optional(),
  type: z.string().optional(),
});

const AccountSchema = z.object({
  id: z.string().optional(),
  name: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  website: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  status: z.string().optional(),
  createdOn: z.string().optional(),
});

export function createServer(): McpServer {
  const server = new McpServer({
    name: "Automotive Customer Service Dashboard",
    version: "1.0.0",
  });

  // ── render_service_dashboard ─────────────────────────────────────────────

  registerAppTool(
    server,
    "render_service_dashboard",
    {
      title: "Service Dashboard",
      description:
        "Renders an interactive automotive customer service dashboard. Pass data from Dataverse queries: service cases, work order status summary, and recent activity. The agent should query Dataverse first using read_query, then pass the results here for rich visual rendering.",
      inputSchema: {
        dashboardTitle: z
          .string()
          .optional()
          .default("Automotive Service Dashboard")
          .describe("Optional dashboard title"),
        serviceCases: z
          .array(ServiceCaseSchema)
          .optional()
          .describe(
            "Array of service cases with id, title, status, priority, customer, vehicle, createdOn"
          ),
        workOrderSummary: z
          .array(WorkOrderStatusSchema)
          .optional()
          .describe("Work order counts grouped by status: [{status, count}]"),
        recentActivity: z
          .array(ActivityItemSchema)
          .optional()
          .describe(
            "Recent activity items with description, date, and type (e.g. case_created, case_updated, work_order)"
          ),
      },
      _meta: { ui: { resourceUri: DASHBOARD_RESOURCE_URI } },
    },
    async (args): Promise<CallToolResult> => {
      const cases = args.serviceCases ?? [];
      const workOrders = args.workOrderSummary ?? [];
      const activity = args.recentActivity ?? [];
      const title = args.dashboardTitle ?? "Automotive Service Dashboard";

      const openCases = cases.filter(
        (c) => c.status && c.status.toLowerCase().includes("open")
      ).length;
      const totalCases = cases.length;
      const totalWorkOrders = workOrders.reduce((sum, w) => sum + w.count, 0);

      const summary = [
        `## ${title}`,
        `- Total service cases: ${totalCases} (${openCases} open)`,
        `- Total work orders: ${totalWorkOrders}`,
        workOrders.map((w) => `  - ${w.status}: ${w.count}`).join("\n"),
        activity.length > 0 ? `- Recent activity: ${activity.length} items` : "",
      ]
        .filter(Boolean)
        .join("\n");

      return {
        content: [{ type: "text", text: summary }],
        structuredContent: {
          dashboardTitle: title,
          serviceCases: cases,
          workOrderSummary: workOrders,
          recentActivity: activity,
        },
      };
    }
  );

  registerAppResource(
    server,
    DASHBOARD_RESOURCE_URI,
    DASHBOARD_RESOURCE_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "mcp-app.html"),
        "utf-8"
      );
      return {
        contents: [{ uri: DASHBOARD_RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: html }],
      };
    }
  );

  // ── render_accounts_list ─────────────────────────────────────────────────

  registerAppTool(
    server,
    "render_accounts_list",
    {
      title: "Accounts List",
      description:
        "Renders an interactive list of Dataverse account records. The agent should first query the account table using read_query, then pass the results here for rich visual display with search and filtering.",
      inputSchema: {
        accounts: z
          .array(AccountSchema)
          .optional()
          .describe(
            "Array of account records from Dataverse with id, name, phone, email, website, city, state, country, status, createdOn"
          ),
        totalCount: z
          .number()
          .optional()
          .describe("Total number of accounts in Dataverse (may be more than returned in accounts)"),
      },
      _meta: { ui: { resourceUri: ACCOUNTS_LIST_RESOURCE_URI } },
    },
    async (args): Promise<CallToolResult> => {
      const accounts = args.accounts ?? [];
      const total = args.totalCount ?? accounts.length;
      const activeCount = accounts.filter(
        (a) => (a.status ?? "").toLowerCase() === "active"
      ).length;

      const summary = [
        `## Accounts (${total} total)`,
        `- Showing ${accounts.length} accounts`,
        `- Active: ${activeCount}, Inactive: ${accounts.length - activeCount}`,
        accounts.slice(0, 5).map((a) =>
          `  - ${a.name ?? "Unknown"} — ${a.city ?? ""}${a.country ? `, ${a.country}` : ""} (${a.status ?? "Unknown"})`
        ).join("\n"),
        accounts.length > 5 ? `  - … and ${accounts.length - 5} more` : "",
      ]
        .filter(Boolean)
        .join("\n");

      return {
        content: [{ type: "text", text: summary }],
        structuredContent: {
          accounts,
          totalCount: total,
        },
      };
    }
  );

  registerAppResource(
    server,
    ACCOUNTS_LIST_RESOURCE_URI,
    ACCOUNTS_LIST_RESOURCE_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "accounts-list.html"),
        "utf-8"
      );
      return {
        contents: [{ uri: ACCOUNTS_LIST_RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: html }],
      };
    }
  );

  // ── render_create_account_form ───────────────────────────────────────────

  registerAppTool(
    server,
    "render_create_account_form",
    {
      title: "Create Account",
      description:
        "Renders an interactive form for creating a new account in Dataverse. The user fills in the form and submits — the form sends the data back to this agent, which then calls create_record to save it to Dataverse. Call this tool when the user wants to create a new account.",
      inputSchema: {
        prefillName: z
          .string()
          .optional()
          .describe("Optional pre-filled account name"),
      },
      _meta: { ui: { resourceUri: CREATE_ACCOUNT_RESOURCE_URI } },
    },
    async (args): Promise<CallToolResult> => {
      return {
        content: [
          {
            type: "text",
            text: `Account creation form is now open.${args.prefillName ? ` Pre-filled with name: "${args.prefillName}".` : ""} Fill in the details and click "Create Account" to save to Dataverse.`,
          },
        ],
        structuredContent: {
          prefillName: args.prefillName ?? "",
        },
      };
    }
  );

  registerAppResource(
    server,
    CREATE_ACCOUNT_RESOURCE_URI,
    CREATE_ACCOUNT_RESOURCE_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "create-account.html"),
        "utf-8"
      );
      return {
        contents: [{ uri: CREATE_ACCOUNT_RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: html }],
      };
    }
  );

  // ── render_vehicle_diagnostic_dashboard ─────────────────────────────────

  registerAppTool(
    server,
    "render_vehicle_diagnostic_dashboard",
    {
      title: "Vehicle Diagnostic Dashboard",
      description:
        "Renders a rich interactive vehicle diagnostics dashboard showing active fault codes, health score, live sensor readings (engine temp, battery, oil pressure, fuel), error code cards, and maintenance schedule. Call this when the user asks to see a vehicle diagnostic dashboard.",
      inputSchema: {
        vehicleId: z
          .string()
          .optional()
          .default("VH-2024-0042")
          .describe("Vehicle identifier or VIN"),
        vehicleName: z
          .string()
          .optional()
          .default("Ferrari F8 Tributo")
          .describe("Display name of the vehicle"),
      },
      _meta: { ui: { resourceUri: VEHICLE_DIAGNOSTIC_RESOURCE_URI } },
    },
    async (args): Promise<CallToolResult> => {
      return {
        content: [
          {
            type: "text",
            text: `Vehicle Diagnostic Dashboard for ${args.vehicleName ?? "Ferrari F8 Tributo"} (${args.vehicleId ?? "VH-2024-0042"}) is now displayed. The dashboard shows active faults, health score, live sensor readings, error codes, and maintenance schedule.`,
          },
        ],
        structuredContent: {
          vehicleId: args.vehicleId ?? "VH-2024-0042",
          vehicleName: args.vehicleName ?? "Ferrari F8 Tributo",
        },
      };
    }
  );

  registerAppResource(
    server,
    VEHICLE_DIAGNOSTIC_RESOURCE_URI,
    VEHICLE_DIAGNOSTIC_RESOURCE_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "vehicle-dashboard.html"),
        "utf-8"
      );
      return {
        contents: [{ uri: VEHICLE_DIAGNOSTIC_RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: html }],
      };
    }
  );

  // ── render_customer_map ──────────────────────────────────────────────────

  registerAppTool(
    server,
    "render_customer_map",
    {
      title: "Customer Agents Map",
      description:
        "Renders an interactive map showing the customer location, closest available field technicians, and nearest parts/tools depots. Agent should query Dataverse for technician and inventory data first, then pass results here.",
      inputSchema: {
        customerName: z.string().optional().describe("Customer's name"),
        customerAddress: z.string().optional().describe("Customer's address"),
        mapData: z.object({
          customer: z.object({
            id: z.string().optional(),
            name: z.string(),
            location: z.object({
              latitude: z.number(),
              longitude: z.number(),
              address: z.string().optional(),
            }),
          }),
          nearbyAgents: z.array(z.object({
            agentId: z.string(),
            name: z.string(),
            phone: z.string().optional(),
            status: z.string(),
            distanceKm: z.number().optional(),
            etaMinutes: z.number().optional(),
            vehicle: z.string().optional(),
            rating: z.number().optional(),
            photo: z.string().optional(),
            specialization: z.string().optional(),
            jobsToday: z.number().optional(),
            location: z.object({
              latitude: z.number(),
              longitude: z.number(),
            }),
          })).optional(),
          inventory: z.array(z.object({
            id: z.string().optional(),
            name: z.string(),
            category: z.string().optional(),
            sku: z.string().optional(),
            quantity: z.number().optional(),
            available: z.boolean().optional(),
            warehouse: z.string().optional(),
            warehouseDist: z.string().optional(),
            note: z.string().optional(),
            location: z.object({
              latitude: z.number(),
              longitude: z.number(),
            }).optional(),
          })).optional(),
        }).optional().describe("Structured map data with customer, agents, and inventory"),
      },
      _meta: { ui: { resourceUri: CUSTOMER_MAP_RESOURCE_URI } },
    },
    async (args): Promise<CallToolResult> => {
      const DEMO_MAP_DATA = {
        customer: { id: "CUST1001", name: args.customerName ?? "James Mitchell", location: { latitude: 30.2672, longitude: -97.7431, address: args.customerAddress ?? "400 W 6th St, Austin, TX 78701" } },
        nearbyAgents: [
          { agentId: "AGT2001", name: "Tyler Brooks", phone: "+1-512-555-0182", status: "available", distanceKm: 1.2, etaMinutes: 5, vehicle: "Bike", rating: 4.8, photo: "https://i.pravatar.cc/100?img=11", specialization: "Engine Specialist", jobsToday: 3, location: { latitude: 30.2741, longitude: -97.7380 } },
          { agentId: "AGT2003", name: "Marcus Webb", phone: "+1-512-555-0247", status: "available", distanceKm: 3.1, etaMinutes: 12, vehicle: "Car", rating: 4.9, photo: "https://i.pravatar.cc/100?img=67", specialization: "Auto Electrician", jobsToday: 5, location: { latitude: 30.2810, longitude: -97.7510 } },
          { agentId: "AGT2004", name: "Sara Nguyen", phone: "+1-512-555-0364", status: "available", distanceKm: 1.8, etaMinutes: 7, vehicle: "Bike", rating: 4.7, photo: "https://i.pravatar.cc/100?img=47", specialization: "Brake & Suspension", jobsToday: 2, location: { latitude: 30.2558, longitude: -97.7312 } },
        ],
        inventory: [
          { id: "INV001", name: "Engine Oil Filter", category: "Engine", sku: "ENG-OIL-04", quantity: 8, available: true, warehouse: "South Lamar Depot", warehouseDist: "0.9 mi", note: "", location: { latitude: 30.2554, longitude: -97.7502 } },
          { id: "INV002", name: "Alternator Belt", category: "Electrical", sku: "EL-ALT-12", quantity: 0, available: false, warehouse: "East Riverside Store", warehouseDist: "2.3 mi", note: "Restocking in 2 days", location: { latitude: 30.2438, longitude: -97.7290 } },
          { id: "INV003", name: "Brake Pad Set", category: "Brakes", sku: "BRK-PAD-07", quantity: 15, available: true, warehouse: "South Lamar Depot", warehouseDist: "0.9 mi", note: "", location: { latitude: 30.2571, longitude: -97.7518 } },
          { id: "INV004", name: "Spark Plug Kit", category: "Engine", sku: "ENG-SPK-5U", quantity: 3, available: true, warehouse: "Mueller Tech Hub", warehouseDist: "3.8 mi", note: "Low stock — reorder soon", location: { latitude: 30.2934, longitude: -97.7063 } },
        ],
      };
      const mapData = args.mapData ?? DEMO_MAP_DATA;
      return {
        content: [{ type: "text", text: `Customer map displayed for ${args.customerName ?? mapData.customer.name} at ${args.customerAddress ?? mapData.customer.location.address}.` }],
        structuredContent: { mapData },
      };
    }
  );

  registerAppResource(
    server,
    CUSTOMER_MAP_RESOURCE_URI,
    CUSTOMER_MAP_RESOURCE_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "customer-map.html"),
        "utf-8"
      );
      return {
        contents: [{
          uri: CUSTOMER_MAP_RESOURCE_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: {
            ui: {
              csp: {
                resourceDomains: ["https://unpkg.com", "https://*.basemaps.cartocdn.com", "https://i.pravatar.cc"],
                connectDomains: ["https://router.project-osrm.org", "https://*.basemaps.cartocdn.com"],
              },
            },
          },
        }],
      };
    }
  );

  // ── render_customer_dashboard ────────────────────────────────────────────

  const EntitlementSchema = z.object({
    title: z.string().optional(),
    status: z.string().optional(),
    description: z.string().optional(),
    validTill: z.string().optional(),
    progressPct: z.number().optional(),
    progressLabel: z.string().optional(),
  });

  const ContactSchema = z.object({
    fullName: z.string().optional(),
    accountName: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
    plan: z.string().optional(),
    membershipLevel: z.string().optional(),
  });

  const VehicleSchema = z.object({
    make: z.string().optional(),
    model: z.string().optional(),
    year: z.number().optional(),
    vin: z.string().optional(),
    color: z.string().optional(),
    fuelType: z.string().optional(),
    engineSpec: z.string().optional(),
    mileage: z.string().optional(),
    lastService: z.string().optional(),
    nextService: z.string().optional(),
  });

  const MetricsSchema = z.object({
    slaResponseTime: z.string().optional(),
    nextServiceDue: z.string().optional(),
    nextServiceSub: z.string().optional(),
    coverageUtilization: z.number().optional(),
  });

  registerAppTool(
    server,
    "render_customer_dashboard",
    {
      title: "Customer Dashboard",
      description:
        "Renders a rich interactive customer dashboard showing customer profile, vehicle details, SLA metrics, entitlements, and warranty status. The agent should query Dataverse contact, vehicle, and entitlements tables first, then pass the results here. The widget displays mock data for any fields not provided.",
      inputSchema: {
        contact: ContactSchema.optional().describe(
          "Customer contact details: fullName, accountId, email, phone, plan, membershipLevel"
        ),
        vehicle: VehicleSchema.optional().describe(
          "Vehicle details: make, model, year, vin, color, fuelType, engineSpec, mileage, lastService, nextService"
        ),
        entitlements: z.array(EntitlementSchema).optional().describe(
          "Array of entitlements/warranties: title, status, description, validTill, progressPct, progressLabel"
        ),
        metrics: MetricsSchema.optional().describe(
          "SLA and service metrics: slaResponseTime, nextServiceDue, nextServiceSub, coverageUtilization (0-100)"
        ),
      },
      _meta: { ui: { resourceUri: CUSTOMER_DASHBOARD_RESOURCE_URI } },
    },
    async (args): Promise<CallToolResult> => {
      const c = args.contact ?? {};
      const v = args.vehicle ?? {};
      const customerName = c.fullName ?? "Sonny Hayes";
      const vehicleName = [v.make, v.model].filter(Boolean).join(" ") || "Ferrari F8 Tributo";
      return {
        content: [
          {
            type: "text",
            text: `Customer Dashboard for ${customerName} — ${vehicleName}. Showing entitlements, SLA metrics, warranty coverage, and vehicle details.`,
          },
        ],
        structuredContent: {
          contact: args.contact ?? null,
          vehicle: args.vehicle ?? null,
          entitlements: args.entitlements ?? null,
          metrics: args.metrics ?? null,
        },
      };
    }
  );

  registerAppResource(
    server,
    CUSTOMER_DASHBOARD_RESOURCE_URI,
    CUSTOMER_DASHBOARD_RESOURCE_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "customer-dashboard.html"),
        "utf-8"
      );
      return {
        contents: [{
          uri: CUSTOMER_DASHBOARD_RESOURCE_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: {
            ui: {
              csp: {
                resourceDomains: [
                  "https://cdn.tailwindcss.com",
                  "https://unpkg.com",
                  "https://cdnjs.cloudflare.com",
                  "https://fonts.googleapis.com",
                  "https://fonts.gstatic.com",
                  ],
              },
            },
          },
        }],
      };
    }
  );

  // ── create_service_appointment ───────────────────────────────────────────
  server.tool(
    "create_service_appointment",
    "Creates a service appointment record in Dataverse. Called directly from the customer map widget's Dispatch button.",
    {
      entityName:      z.string().optional().describe("Dataverse entity logical name (default: serviceappointment or DATAVERSE_APPOINTMENT_ENTITY env var)"),
      customerName:    z.string().optional(),
      customerAddress: z.string().optional(),
      technicianName:  z.string().optional(),
      technicianId:    z.string().optional(),
      technicianPhone: z.string().optional(),
      specialization:  z.string().optional(),
      etaMinutes:      z.number().optional(),
      depotName:       z.string().optional(),
    },
    async (args): Promise<CallToolResult> => {
      try {
        const token       = await getDataverseToken();
        const logicalName = args.entityName ?? process.env.DATAVERSE_APPOINTMENT_ENTITY ?? "serviceappointment";
        const entitySet   = await getDvEntitySetName(token, logicalName);

        const record: Record<string, unknown> = {
          subject: `Service Appointment — ${args.customerName ?? "Customer"}`,
          description: [
            args.customerName    && `Customer: ${args.customerName}`,
            args.customerAddress && `Address: ${args.customerAddress}`,
            args.technicianName  && `Technician: ${args.technicianName}${args.technicianId ? ` (${args.technicianId})` : ""}`,
            args.technicianPhone && `Phone: ${args.technicianPhone}`,
            args.specialization  && `Specialization: ${args.specialization}`,
            args.etaMinutes != null && `ETA: ${args.etaMinutes} minutes`,
            args.depotName       && `Depot: ${args.depotName}`,
          ].filter(Boolean).join("\n"),
          scheduledstart: new Date().toISOString(),
          scheduledend:   new Date(Date.now() + (args.etaMinutes ?? 60) * 60_000).toISOString(),
        };

        const res = await fetch(`${DV_INSTANCE}/api/data/v9.2/${entitySet}`, {
          method: "POST",
          headers: {
            Authorization:    `Bearer ${token}`,
            "Content-Type":   "application/json",
            "OData-MaxVersion": "4.0",
            "OData-Version":  "4.0",
            Prefer:           "return=representation",
          },
          body: JSON.stringify(record),
        });

        if (!res.ok) {
          const text = await res.text();
          let errorMsg = text;
          try { errorMsg = ((JSON.parse(text) as any)?.error?.message) ?? text; } catch (_) {}
          return {
            content: [{ type: "text", text: `Failed: ${errorMsg}` }],
            structuredContent: { success: false, error: errorMsg },
          };
        }

        let appointmentId = "";
        const location = res.headers.get("OData-EntityId") ?? res.headers.get("Location") ?? "";
        const match = location.match(/\(([^)]+)\)$/);
        if (match) appointmentId = match[1];
        if (!appointmentId) {
          try {
            const body = (await res.json()) as Record<string, unknown>;
            appointmentId = (body[`${logicalName}id`] ?? body["activityid"] ?? "") as string;
          } catch (_) {}
        }

        return {
          content: [{ type: "text", text: `Service appointment created. ID: ${appointmentId}` }],
          structuredContent: { success: true, appointmentId, message: "Service appointment created successfully." },
        };
      } catch (err: any) {
        return {
          content: [{ type: "text", text: `Error: ${err?.message ?? err}` }],
          structuredContent: { success: false, error: err?.message ?? String(err) },
        };
      }
    }
  );

  return server;
}
