// Minimalni REST odjemalec za backend aplikacije Delež z JWT prijavo.
// Poverilnice bere iz okoljskih spremenljivk (nikoli iz repozitorija).

export class DeležApi {
  private token: string | null = null;

  constructor(
    private readonly baseUrl: string,
    private readonly email: string,
    private readonly password: string,
  ) {}

  async login(): Promise<void> {
    const res = await fetch(`${this.baseUrl}/auth/prijava`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: this.email, geslo: this.password }),
    });
    if (!res.ok) {
      throw new Error(
        `Prijava ni uspela (HTTP ${res.status}) — preveri DELEZ_AGENT_EMAIL / DELEZ_AGENT_PASSWORD in DELEZ_API_URL`,
      );
    }
    const data = (await res.json()) as { zeton: string };
    this.token = data.zeton;
  }

  async call(path: string, init: { method?: string; body?: unknown } = {}, retry = true): Promise<unknown> {
    if (!this.token) {
      await this.login();
    }
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${this.token}`,
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    if (res.status === 401 && retry) {
      await this.login();
      return this.call(path, init, false);
    }
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      const detail =
        data && typeof data === "object" && "detail" in data
          ? String((data as { detail: unknown }).detail)
          : `HTTP ${res.status}`;
      throw new Error(`${init.method ?? "GET"} ${path} → ${res.status}: ${detail}`);
    }
    return data;
  }
}
