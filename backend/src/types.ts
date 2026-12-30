export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  DVBH_SERVICE: Fetcher;
  BOOTSTRAP_ADMIN_EMAIL: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string;
  FRONTEND_URL: string;
  SESSION_SECRET: string;
  DVBH_API_BASE: string;
  DVBH_MUA_LK_API_KEY?: string;
  LINHKIEN_SERVICE: Fetcher;
  LINHKIEN_API_BASE: string;
  LINHKIEN_API_KEY?: string;
  ODOO_CA_API_BASE?: string;   // API ca bao hanh CRM Odoo (Karofi + 3T) cua Giam doc
  ODOO_CA_API_KEY?: string;
  MAIL_CHE_DO?: string;        // "that" = gui that qua Gmail; khac / khong dat = che do thu (khong goi Gmail)    // secret, ban goc kho etx87-khoa muadoanhthudvbh__ODOO_CA_API_KEY
  LOCAL_DEV_BYPASS_AUTH?: string;
}

export interface AppUser {
  email: string;
  ten: string | null;
  vai_tro: string | null;
  trang_thai_duyet: string;
  id_ktv?: string | null;      // KTV: JSON mảng mã KTV
  khu_vuc_gs?: string | null;  // GS: JSON mảng mã khu vực
}

declare module "hono" {
  interface ContextVariableMap {
    email: string;
    user: AppUser;
  }
}
