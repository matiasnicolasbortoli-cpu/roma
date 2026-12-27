const P: Record<string, string> = {
  hoy: 'M8 3v3M16 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM9 14.5l2 2 4-4',
  plan: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z',
  mas: 'M12 5v14M5 12h14', vision: 'M4 5h16v14H4zM4 16l4.5-5 4 4 2.5-2.5L20 17M15.5 9.5h.01', informe: 'M5 20V11M12 20V4M19 20v-6',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', atras: 'M15 5l-7 7 7 7', sig: 'M9 5l7 7-7 7', cerrar: 'M6 6l12 12M18 6L6 18', ok: 'M5 12.5l4.5 4.5L19 7.5',
  subir: 'M12 19V6M6 12l6-6 6 6', bajar: 'M12 5v13M6 12l6 6 6-6', editar: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', play: 'M8 5l11 7-11 7z', pausa: 'M9 5v14M15 5v14', orden: 'M8 5v14M4 9l4-4 4 4M16 19V5M12 15l4 4 4-4',
  entreno: 'M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12', carrera: 'M3 17l5-6 4 3 4-8 5 5', negocio: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', conversacion: 'M4 5h16v11H10l-5 4v-4H4z',
  estudio: 'M12 7c-2-2-5-2-8-2v13c3 0 6 0 8 2 2-2 5-2 8-2V5c-3 0-6 0-8 2ZM12 7v13', ingles: 'M4 19L9 6l5 13M5.7 15h6.6M15 9h6M18 7v2c0 4-1 6-3 8M16 12c1 2 3 4 5 5',
  dinero: 'M17 7a6 6 0 1 0 0 10M4 10.5h9M4 13.5h9', peso: 'M5 5h14v14H5zM9 9a4 4 0 0 1 6 0l-2 2h-2z', movil: 'M7 3h10v18H7zM11 18h2', sueno: 'M19 14A8 8 0 1 1 10 5a6.500 6.500 0 0 0 9 9Z',
  diario: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', metrica: 'M4 18l5-6 4 3 7-9', candado: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', foto: 'M4 7h4l1.500-2h5L16 7h4v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', menos: 'M6 12h12',
}
export type NombreIcono = keyof typeof P
export const Icono = ({ n, t = 24 }: { n: string; t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>
)
