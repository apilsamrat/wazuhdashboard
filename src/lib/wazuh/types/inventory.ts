export interface EndpointProcess {
  pid: number;
  name: string;
  cmd: string;
  user: string;
  cpu_percent: number;
  memory_mb: number;
  agent_id: string;
  agent_name: string;
}

export interface EndpointPort {
  protocol: 'tcp' | 'udp' | 'tcp6' | 'udp6';
  local_ip: string;
  local_port: number;
  process_name: string;
  pid: number;
  state: 'LISTENING' | 'ESTABLISHED' | 'CLOSE_WAIT' | 'TIME_WAIT';
  agent_id: string;
  agent_name: string;
}

export interface EndpointPackage {
  name: string;
  version: string;
  vendor: string;
  architecture: string;
  agent_id: string;
  agent_name: string;
}

export interface EndpointNetworkInterface {
  name: string;
  ipv4: string;
  mac: string;
  mtu: number;
  state: 'up' | 'down';
  agent_id: string;
  agent_name: string;
}

export interface SyscollectorInventory {
  processes: EndpointProcess[];
  ports: EndpointPort[];
  packages: EndpointPackage[];
  interfaces: EndpointNetworkInterface[];
}
