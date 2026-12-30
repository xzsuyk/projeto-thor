/** Ícones do app, desenhados na mesma grade de 24 com traço de 1,9. */
const DESENHOS = {
  hoje: 'M13.5 2.5 5.5 13.6h5.2l-1 7.9 8.8-11.7h-5.7z',
  treino: 'M3 9.5v5M6 6.5v11M18 6.5v11M21 9.5v5M6 12h12',
  maquina: 'M5 21V3h14v18M5 7h14M9.5 7v5.5M14.5 7v5.5M8 12.5h8v4.5H8zM3 21h18',
  comida: 'M7 3v7.5M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M7 10.5V21M17 21v-7M17 14c-2 0-3-1.6-3-5.2C14 5.4 15.4 3 17 3s3 2.4 3 5.8c0 3.6-1 5.2-3 5.2z',
  progresso: 'M3.5 17.5 9 11.5l4 3.5 7.5-8.5M15.5 6.5h5v5',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM9 14.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z',
  voltar: 'M15 5l-7 7 7 7',
  avancar: 'M9 5l7 7-7 7',
  descer: 'M5 9l7 7 7-7',
  subir: 'M12 19.5V5M5.5 11.5 12 5l6.5 6.5',
  mais: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  fechar: 'M6 6l12 12M18 6 6 18',
  certo: 'M5 12.5l4.6 4.6L19.5 7',
  tocar: 'M8 5.2v13.6L19 12z',
  pausa: 'M8.5 5.5v13M15.5 5.5v13',
  expandir: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
  trocar: 'M4 8.5h14.5L15 5M20 15.5H5.5L9 19',
  relogio: 'M12 7.5V12l3 2M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z',
  buscar: 'M15.5 15.5 21 21M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z',
  lixeira: 'M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5 7.5 20h9l1-13.5M10.5 10.5v6M13.5 10.5v6',
  baixar: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4.5 20h15',
  enviar: 'M12 16V5M7.5 9.5 12 5l4.5 4.5M4.5 20h15',
  balanca: 'M5 4h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 4zM8 11.5a4.2 4.2 0 0 1 8 0zM12 11.5l1.4-2.2',
  camera: 'M4.5 7.5H8l1.5-2.5h5L16 7.5h3.5A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9a1.5 1.5 0 0 1 1.5-1.5zM12 9.8a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2z',
  info: 'M12 11v5.5M12 7.6v.2M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z',
  alerta: 'M12 9v4.8M12 16.8v.2M12 3.8 2.8 19.7h18.4z',
  trofeu: 'M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 5.5H4.2c0 3 1.2 4.7 3.6 5M16.5 5.5h3.3c0 3-1.2 4.7-3.6 5M12 14v3.5M8.5 20.5h7M10 17.5h4v3h-4z',
  gota: 'M12 3.5c3.6 4.2 5.8 7.3 5.8 10.4a5.8 5.8 0 0 1-11.6 0c0-3.1 2.2-6.2 5.8-10.4z',
  lapis: 'M4.5 19.5l1-4.2L16.2 4.6l3.2 3.2L8.7 18.5z',
  lista: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.2M4.5 12h.2M4.5 17.5h.2',
  som: 'M4.5 9.5v5H8l4.500 4V5.500L8 9.500zM16 9.200a4 4 0 0 1 0 5.600M18.600 6.600a7.800 7.800 0 0 1 0 10.800',
  celular: 'M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3zM11 18h2',
  vibrar: 'M9.500 5h5a1.200 1.200 0 0 1 1.200 1.200v11.600a1.200 1.200 0 0 1-1.200 1.200h-5a1.200 1.200 0 0 1-1.200-1.200V6.200A1.200 1.200 0 0 1 9.500 5zM5 9v6M19 9v6M2 10.800v2.400M22 10.800v2.400',
  escudo: 'M12 3.500 5 6v5.300c0 4.200 2.800 7.300 7 9.200 4.200-1.900 7-5 7-9.200V6zM9 11.800l2.200 2.200 3.900-4',
  fogo: 'M12 3c.6 3.4 5.5 5.4 5.5 10.6A5.5 5.5 0 0 1 12 20.5a5.5 5.5 0 0 1-5.5-5.7c0-2.3 1.2-3.7 2.2-5 .5 1.4 1.1 2 1.8 2.3C10.200 9 10.600 5.600 12 3z',
  cadeado: 'M6 10.5h12a1 1 0 0 1 1 1V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7.5a1 1 0 0 1 1-1zM8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.5',
  galeria: 'M5 4.5h14A1.5 1.5 0 0 1 20.5 6v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5zM4 17l5-5 4 4 2.5-2.5 4.5 4.5M15.5 8v.8',
  copiar: 'M8.5 8.5h11v11.5h-11zM15.500 8.500V4h-11v11.500h4',
} as const;
export type NomeIcone = keyof typeof DESENHOS;

export function Icone({ nome, tamanho = 24, className }: { nome: NomeIcone; tamanho?: number; className?: string }) {
  const cheio = nome === 'tocar' || nome === 'hoje';
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="0 0 24 24" fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={cheio ? 1.2 : 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={DESENHOS[nome]} />
    </svg>
  );
}
