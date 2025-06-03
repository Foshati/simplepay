interface Window {
  ethereum?: {
    isMetaMask?: boolean;
    request: (request: { method: string; params?: Array<unknown> }) => Promise<unknown>;
    on: (event: string, callback: (result: unknown) => void) => void;
    removeListener: (event: string, callback: (result: unknown) => void) => void;
    selectedAddress?: string;
    chainId?: string;
    isConnected?: () => boolean;
  };
}
