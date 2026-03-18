export interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
}

export interface Movie {
  title: string;
  year: number | null;
  poster_path: string | null;
  providers: Provider[];
}
