// Sombras em camadas, no lugar da borda sólida de 1px.
// Cada camada é: deslocamento X, deslocamento Y, desfoque, expansão (opcional) e cor.
// A primeira camada do card (0 0 0 1px) é um contorno quase invisível; as outras dão profundidade.
// boxShadow só funciona na nova arquitetura do React Native, que o Expo 58 já usa.
export const elevation = {
  card: "0 0 0 1px rgba(30, 33, 48, 0.05), 0 1px 2px rgba(30, 33, 48, 0.05), 0 8px 20px -6px rgba(30, 33, 48, 0.1)",
  pill: "0 0 0 1px rgba(30, 33, 48, 0.08), 0 1px 2px rgba(30, 33, 48, 0.05)", // botão Ajuda
  primary: "0 1px 2px rgba(90, 79, 207, 0.3), 0 10px 24px -8px rgba(90, 79, 207, 0.55)", // botão principal: a sombra puxa para a cor dele
  tabBar: "0 -1px 0 rgba(30, 33, 48, 0.06), 0 -8px 24px -12px rgba(30, 33, 48, 0.1)", // barra de abas: sombra para cima, no lugar da linha
} as const;
