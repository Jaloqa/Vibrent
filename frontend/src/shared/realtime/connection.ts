import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from "@microsoft/signalr";
import { API_BASE, currentToken } from "../api/client";

let connection: HubConnection | null = null;
let connectedToken: string | null = null;
let starting: Promise<HubConnection> | null = null;

function build(): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(`${API_BASE}/hubs/realtime`, { accessTokenFactory: () => currentToken() ?? "" })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build();
}

export async function realtime(): Promise<HubConnection> {
  const token = currentToken();
  if (!token) throw new Error("Not signed in");
  if (connection && connectedToken !== token) await stopRealtime();
  if (!connection) {
    connection = build();
    connectedToken = token;
  }
  const current = connection;
  if (current.state === HubConnectionState.Connected) return current;
  if (current.state === HubConnectionState.Disconnected)
    starting = current.start().then(
      () => current,
      (error: unknown) => {
        starting = null;
        throw error;
      },
    );
  return starting ?? current;
}

export async function stopRealtime(): Promise<void> {
  const current = connection;
  connection = null;
  connectedToken = null;
  starting = null;
  if (current) await current.stop();
}
