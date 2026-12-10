import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Auth from './Auth.jsx';
import PWAInstallButton from './PWAInstallButton.jsx';
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { StatusBar, Style as StatusBarStyle } from '@capacitor/status-bar';
import { App as CapacitorApp } from '@capacitor/app';
import OneSignal from '@onesignal/capacitor-plugin';
import { LocalNotifications } from '@capacitor/local-notifications';
import { supabase } from './lib/supabase.js';
import {
  Activity, Bell, BookOpen, CalendarDays, Calculator, Check, ChevronRight, Download, Droplets, Egg,
  Fish, Heart, HeartPulse, Home, Menu, MessageCircle, Pencil, Plus, Search, Settings, Trash2,
  Sparkles, Thermometer, Waves, X, Copy, Stethoscope, Wrench, Wallet, Camera
} from 'lucide-react';

const APP_VERSION = import.meta.env.VITE_APP_VERSION || '2.1.1';
const APK_DOWNLOAD_URL = 'https://github.com/andrino0/AquaProFish/releases/download/apk-latest/AquaProFish.apk';
function isVersionNewer(latest, installed) {
  const parse = value => {
    const [core, prerelease = ''] = String(value).split('-', 2);
    return { parts: core.split('.').map(part => Number(part) || 0), prerelease };
  };
  const a = parse(latest);
  const b = parse(installed);
  for (let i = 0; i < Math.max(a.parts.length, b.parts.length); i++) {
    const av = a.parts[i] || 0;
    const bv = b.parts[i] || 0;
    if (av > bv) return true;
    if (av < bv) return false;
  }
  if (a.prerelease && !b.prerelease) return false;
  if (!a.prerelease && b.prerelease) return true;
  return Boolean(a.prerelease && b.prerelease && a.prerelease.localeCompare(b.prerelease, undefined, { numeric: true }) > 0);
}

const initialTanks = [];
const initialFish = [];
const initialTasks = [];
const initialPosts = [];
const taskCategories = [
  { value: 'tpa', label: 'TPA / troca parcial', icon: '💧' },
  { value: 'feeding', label: 'Alimentação', icon: '🍽️' },
  { value: 'filter_cleaning', label: 'Limpeza do filtro', icon: '🧽' },
  { value: 'glass_cleaning', label: 'Limpeza dos vidros', icon: '🪟' },
  { value: 'media_replacement', label: 'Troca de mídias', icon: '🔄' },
  { value: 'water_test', label: 'Teste da água', icon: '🧪' },
  { value: 'health', label: 'Saúde dos peixes', icon: '🐟' },
  { value: 'other', label: 'Outros cuidados', icon: '📌' }
];

const speciesGuide = [
  {
    name: 'Guppy', latin: 'Poecilia reticulata',
    image: 'https://raw.githubusercontent.com/andrino0/AquaProFish/main/public/guppy-g2-ai-small.webp', photoCredit: 'Imagem ilustrativa criada para o AquaProFish',
    summary: 'Pequeno vivíparo, ativo e famoso pela variedade de cores e caudas.',
    origin: 'América do Sul e Caribe; ocorre naturalmente em diferentes ambientes de água doce.',
    size: 'Machos geralmente 2–3 cm; fêmeas podem chegar a cerca de 5–6 cm.',
    temperature: '22–28 °C', ph: '6,8–7,8', hardness: 'Moderadamente dura a dura',
    aquarium: 'A partir de 40 L para um pequeno grupo, com filtragem e manutenção estáveis.',
    food: 'Onívoro: ração de boa qualidade, complementada com alimento congelado ou vivo apropriado e vegetais.',
    behavior: 'Pacífico e bastante ativo. Manter mais fêmeas que machos ajuda a reduzir o assédio constante às fêmeas.',
    compatibility: 'Convive com espécies pequenas e pacíficas de parâmetros semelhantes. Evite peixes grandes ou que mordam nadadeiras.',
    reproduction: 'É vivíparo: a fêmea libera filhotes já formados. Reproduz-se com facilidade e pode superpovoar o aquário.',
    facts: 'As cores e formatos das caudas foram selecionados por criadores ao longo de muitas gerações. Populações selvagens costumam ter aparência mais discreta.',
    care: 'Evite superlotação e mudanças bruscas de água. Quarentene novos peixes e mantenha a proporção entre machos e fêmeas.'
  },
  {
    name: 'Betta', latin: 'Betta splendens',
    image: 'https://raw.githubusercontent.com/andrino0/AquaProFish/main/public/betta-b3-ai-small.webp', photoCredit: 'Imagem ilustrativa criada para o AquaProFish',
    summary: 'Peixe labirintídeo conhecido pelas cores, nadadeiras e comportamento territorial.',
    origin: 'Sudeste Asiático, especialmente Tailândia e regiões próximas; habita águas rasas e lentas.',
    size: 'Em geral 5–7 cm, sem contar variações de nadadeiras.',
    temperature: '25–28 °C', ph: '6,5–7,5', hardness: 'Baixa a moderada',
    aquarium: 'Prefira aquário de pelo menos 20 L para um exemplar, aquecido, filtrado suavemente e com acesso fácil à superfície.',
    food: 'Predominantemente carnívoro: ração específica de qualidade e pequenas porções de alimentos apropriados ricos em proteína.',
    behavior: 'Machos são territoriais e não devem ser mantidos juntos. Fêmeas também podem apresentar agressividade; convivência exige experiência e espaço.',
    compatibility: 'A opção mais segura é mantê-lo sozinho. Companheiros só devem ser considerados em aquário adequado, com espécies tranquilas e monitoramento.',
    reproduction: 'O macho constrói ninho de bolhas; a reprodução exige preparação, aquário próprio e manejo dos filhotes.',
    facts: 'Possui órgão labirinto, que permite respirar ar atmosférico na superfície. Isso não substitui água limpa e aquário bem cuidado.',
    care: 'Não use potes minúsculos. Evite correnteza forte, temperaturas baixas e decoração pontiaguda que possa rasgar as nadadeiras.'
  },
  {
    name: 'Platy', latin: 'Xiphophorus maculatus',
    image: 'https://raw.githubusercontent.com/andrino0/AquaProFish/main/public/plati-p1-wagtail.jpg', photoCredit: 'Fred quatro14 brazil · domínio público · Wikimedia Commons',
    summary: 'Vivíparo sociável, resistente e disponível em muitas cores.',
    origin: 'América Central, em águas doces e ambientes de correnteza fraca.',
    size: 'Cerca de 4–6 cm.',
    temperature: '22–26 °C', ph: '7,0–8,2', hardness: 'Moderada a dura',
    aquarium: 'A partir de 60 L para um grupo pequeno, com plantas e espaço para natação.',
    food: 'Onívoro: ração variada, alimentos vegetais e pequenas porções de alimentos congelados apropriados.',
    behavior: 'Geralmente pacífico e ativo. Prefira grupos com mais fêmeas que machos para reduzir perseguições.',
    compatibility: 'Pode conviver com outros peixes pacíficos que apreciem água semelhante. Evite predadores e espécies agressivas.',
    reproduction: 'Vivíparo e prolífico. Filhotes podem aparecer regularmente quando há machos e fêmeas no mesmo aquário.',
    facts: 'Há muitas linhagens ornamentais, com padrões e cores bastante diferentes da forma selvagem.',
    care: 'Acompanhe a dureza da água, evite superlotação e planeje o destino dos filhotes para não sobrecarregar o aquário.'
  },
  {
    name: 'Espada', latin: 'Xiphophorus hellerii',
    image: 'https://raw.githubusercontent.com/andrino0/AquaProFish/main/public/espada-e1-vermelho.jpg', photoCredit: 'Wojciech J. Płuciennik · CC BY-SA 4.0 · Wikimedia Commons',
    summary: 'Vivíparo ativo; o macho costuma apresentar uma extensão em forma de espada na cauda.',
    origin: 'México e América Central, em rios e águas doces variadas.',
    size: 'Geralmente 8–12 cm; machos podem parecer maiores por causa da extensão caudal.',
    temperature: '22–28 °C', ph: '7,0–8,0', hardness: 'Moderada a dura',
    aquarium: 'A partir de 80 L para um grupo, pois são nadadores ativos e precisam de comprimento para nadar.',
    food: 'Onívoro: ração de qualidade, vegetais e complementos congelados ou vivos apropriados.',
    behavior: 'Ativo; machos podem disputar território e perseguir fêmeas. Mantenha mais fêmeas que machos.',
    compatibility: 'Prefira peixes pacíficos de porte e parâmetros compatíveis. Evite espécies muito pequenas ou lentas se houver perseguição.',
    reproduction: 'Vivíparo; fêmeas podem armazenar esperma e produzir várias ninhadas após uma única fecundação.',
    facts: 'A famosa “espada” é uma extensão dos raios inferiores da nadadeira caudal dos machos.',
    care: 'Ofereça espaço para natação, tampa segura e água estável. Considere o tamanho adulto antes de escolher o aquário.'
  },
  {
    name: 'Molinésia', latin: 'Poecilia sphenops',
    image: 'https://raw.githubusercontent.com/andrino0/AquaProFish/main/public/molin%C3%A9sia-m3-gold-dust.jpg', photoCredit: 'Marrabbio · CC BY-SA 3.0 · Wikimedia Commons',
    summary: 'Vivíparo robusto, com grande variedade de formas e cores.',
    origin: 'México e América Central; algumas populações vivem em águas com diferentes níveis de salinidade.',
    size: 'Em geral 6–10 cm, dependendo da variedade e da linhagem.',
    temperature: '24–28 °C', ph: '7,0–8,2', hardness: 'Moderada a dura',
    aquarium: 'A partir de 80 L para um grupo pequeno; variedades maiores podem precisar de mais espaço.',
    food: 'Onívora com forte componente vegetal: ração variada, spirulina e vegetais apropriados.',
    behavior: 'Geralmente pacífica e ativa. Mais fêmeas que machos ajuda a diminuir o estresse por perseguição.',
    compatibility: 'Escolha companheiros pacíficos que aceitem água mais mineralizada e alcalina. Não misture espécies incompatíveis só por aparência.',
    reproduction: 'Vivípara e pode reproduzir-se com frequência em aquários comunitários.',
    facts: 'Nem toda molinésia tem as mesmas exigências: variedades como a molinésia-sailfin podem crescer mais e demandar aquários maiores.',
    care: 'É especialmente importante manter água limpa, estável e com mineralização adequada. Não adicione sal automaticamente: avalie as necessidades dos habitantes.'
  } 
  ,
  {
    name: 'Carpa comum', latin: 'Cyprinus carpio',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cyprinus%20carpio.jpg?width=900', photoCredit: 'Dezidor · Wikimedia Commons · licença indicada na página do arquivo',
    summary: 'Espécie de água doce importante na piscicultura, criada para produção de alimento e também em viveiros.',
    origin: 'Originária da Eurásia; introduzida e cultivada em diversas regiões do mundo.',
    size: 'Pode ultrapassar 60 cm e vários quilos em condições favoráveis.',
    temperature: 'Prefere águas temperadas; tolera variações sazonais conforme aclimatação.',
    ph: 'Em geral, água próxima da neutralidade; monitorar estabilidade e alcalinidade.',
    hardness: 'Adapta-se a diferentes níveis de dureza, desde que a água seja estável.',
    aquarium: 'Não é indicada para aquários domésticos comuns. Para criação, planeje viveiro ou sistema de grande porte, filtragem, oxigenação e densidade adequada.',
    food: 'Onívora: consome ração extrusada apropriada, organismos bentônicos e matéria vegetal.',
    behavior: 'Ativa, de fundo e coluna d’água; pode revolver o substrato e aumentar a turbidez.',
    compatibility: 'Avalie tamanho, densidade, temperatura, oxigênio e competição alimentar. Não presuma compatibilidade com peixes ornamentais pequenos.',
    reproduction: 'Desova em águas rasas com vegetação ou substrato adequado; reprodução controlada exige manejo específico.',
    facts: 'É uma das principais espécies de carpa cultivadas no mundo e possui linhagens selecionadas para produção.',
    care: 'Monitore oxigênio dissolvido, amônia, nitrito, temperatura e biomassa. Evite superlotação e introduza peixes em quarentena.'
  },
  {
    name: 'Carpa koi', latin: 'Cyprinus carpio (variedade ornamental)',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Carpa%20Koi%20(Cyprinus%20carpio).jpg?width=900', photoCredit: 'Bramans · CC BY-SA 4.0 · Wikimedia Commons',
    summary: 'Variedade ornamental da carpa comum, selecionada por cores e padrões; cresce bastante e vive por muitos anos.',
    origin: 'Desenvolvida por seleção e criação ornamental no Japão a partir da carpa comum.',
    size: 'Frequentemente 50–80 cm quando adulta; alguns exemplares crescem mais.',
    temperature: 'Tolera variações sazonais em lagos bem manejados; aclimatação gradual é essencial.',
    ph: 'Estável e próximo da neutralidade a levemente alcalino.',
    hardness: 'Moderada é geralmente adequada; estabilidade importa mais que ajustes bruscos.',
    aquarium: 'Indicada para lago ou viveiro amplo, não para aquário doméstico comum. Dimensione pelo tamanho adulto, filtragem biológica e oxigenação.',
    food: 'Ração específica para carpas koi, ajustada à temperatura e à fase de crescimento; complementos apenas apropriados.',
    behavior: 'Sociável, curiosa e de grande porte; produz bastante resíduo e pode remexer o fundo.',
    compatibility: 'Pode conviver com outras koi de porte semelhante em lago adequado. Misturas com espécies menores exigem avaliação de risco e condições da água.',
    reproduction: 'Desova sazonal em condições apropriadas; alevinos exigem espaço, alimento e seleção.',
    facts: 'As cores e padrões são resultado de seleção ornamental; koi e carpa comum pertencem à mesma espécie.',
    care: 'Use filtragem dimensionada para alta carga orgânica, boa circulação e testes frequentes da água. Evite mudanças bruscas e superlotação.'
  },
  {
    name: 'Carpa capim', latin: 'Ctenopharyngodon idella',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Grass%20carp%2001.jpg?width=900', photoCredit: 'USFWS · Wikimedia Commons · domínio público',
    summary: 'Carpa herbívora utilizada em sistemas de piscicultura e, sob manejo, no controle de vegetação aquática.',
    origin: 'Leste da Ásia; introduzida em diferentes países para aquicultura.',
    size: 'Pode atingir grande porte, frequentemente acima de 60 cm.',
    temperature: 'Espécie de águas temperadas a quentes; crescimento depende da temperatura e alimentação.',
    ph: 'Água estável, geralmente próxima da neutralidade.',
    hardness: 'Tolera uma faixa de dureza; mantenha parâmetros estáveis e monitore a alcalinidade.',
    aquarium: 'Não indicada para aquário doméstico. Requer viveiro ou sistema de produção dimensionado para seu porte e demanda de oxigênio.',
    food: 'Principalmente herbívora: consome plantas aquáticas e vegetação adequada; em cultivo pode receber ração formulada.',
    behavior: 'Grande nadadora, geralmente pacífica, mas seu porte exige espaço e manejo.',
    compatibility: 'Avalie tamanho adulto, densidade, oxigênio e disponibilidade de alimento. O uso para controle de plantas depende de autorização e avaliação ambiental local.',
    reproduction: 'A reprodução natural depende de condições específicas de rios; em cultivo costuma exigir técnicas de reprodução induzida.',
    facts: 'Também é conhecida como grass carp e não deve ser confundida com a carpa comum ou koi.',
    care: 'Não introduza em ambientes naturais. Verifique regras ambientais locais e monitore a vegetação para evitar impactos ecológicos.'
  },
  {
    name: 'Tilápia-do-nilo', latin: 'Oreochromis niloticus',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tilapia%20oreochromis%20niloticus%20fish.jpg?width=900', photoCredit: 'Wikimedia Commons · Tilápia-do-Nilo',
    summary: 'Uma das espécies mais importantes da piscicultura de água doce, criada para produção de carne em caixas d’água adaptadas, tanques e viveiros.',
    origin: 'Originária da África; amplamente cultivada em sistemas aquícolas de diversas regiões, inclusive no Brasil.',
    size: 'Em cultivo, o tamanho de abate varia conforme linhagem, duração do ciclo, alimentação e manejo; pode alcançar grande porte.',
    temperature: 'Espécie tropical; desempenho cai em água fria. A faixa adequada depende da fase de criação e do sistema.',
    ph: 'Manter pH estável, geralmente próximo da neutralidade a levemente alcalino; acompanhar alcalinidade.',
    hardness: 'Adapta-se a diferentes níveis de dureza, desde que a água permaneça estável e adequada à produção.',
    aquarium: 'Não é peixe para aquário ornamental comum. Pode ser criada em caixas d’água próprias para aquicultura, tanques-rede autorizados ou viveiros escavados, com dimensionamento, filtragem, renovação e aeração adequados.',
    food: 'Onívora; utilizar ração comercial completa para tilápias, com granulometria e teor de proteína adequados à fase de crescimento. Não substituir a ração por sobras domésticas.',
    behavior: 'Resistente e adaptável, mas pode apresentar territorialidade e competição, especialmente em altas densidades.',
    compatibility: 'Em produção, o policultivo exige planejamento técnico de espécies, tamanhos, densidades e alimentação. Não misturar automaticamente com peixes ornamentais ou espécies predadoras.',
    reproduction: 'Pode reproduzir-se em viveiros; reprodução precoce pode causar superpopulação e desuniformidade. Sistemas comerciais frequentemente usam lotes monossexo obtidos de fornecedores regularizados.',
    facts: 'É valorizada pela carne de sabor suave, bom rendimento e versatilidade culinária. O resultado econômico depende de custo da ração, sobrevivência, conversão alimentar e mercado local.',
    care: 'Acompanhe oxigênio dissolvido, temperatura, pH, amônia, nitrito, biomassa e consumo de ração. Evite superlotação; planeje aeração de emergência, biossegurança, abate higiênico e cadeia de frio. Consulte licenças e regras ambientais locais antes de implantar ou povoar o sistema.'
  },
  {
    name: 'Tilápia vermelha', latin: 'Oreochromis spp. (linhagens híbridas)',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Rednilejf22.JPG?width=900', photoCredit: 'Ramon FVelasquez · CC BY-SA 3.0 · Wikimedia Commons · Red Nile Tilapia',
    summary: 'Nome usado para diferentes linhagens e híbridos de coloração avermelhada, cultivados para produção de alimento e também em sistemas de criação especializados.',
    origin: 'Linhagens desenvolvidas por seleção e cruzamentos de tilápias; a composição genética varia conforme o fornecedor.',
    size: 'O porte de abate depende da linhagem, temperatura, alimentação, densidade e tempo de cultivo.',
    temperature: 'Tropical; manter temperatura apropriada à linhagem e evitar exposição prolongada ao frio.',
    ph: 'Manter pH estável, em geral próximo da neutralidade a levemente alcalino.',
    hardness: 'A estabilidade da água é mais importante que ajustes bruscos; acompanhar alcalinidade e dureza.',
    aquarium: 'Indicada para produção em viveiros e sistemas de aquicultura dimensionados, não para aquários ornamentais domésticos.',
    food: 'Ração completa específica para tilápias, ajustada à fase de desenvolvimento e à qualidade da água.',
    behavior: 'Pode apresentar territorialidade e disputa por alimento; densidade e uniformidade dos lotes influenciam o manejo.',
    compatibility: 'Escolher lotes e espécies com orientação técnica. Não presumir compatibilidade com tilápias de tamanhos diferentes ou peixes ornamentais.',
    reproduction: 'A reprodução e a estabilidade das características variam entre linhagens; adquirir alevinos de fornecedor confiável e regularizado.',
    facts: '“Tilápia vermelha” não identifica uma única espécie ou linhagem universal; confirme origem, desempenho e características com o fornecedor.',
    care: 'Use as mesmas rotinas rigorosas de monitoramento de oxigênio, temperatura, pH, amônia e nitrito. Planeje aeração, densidade, alimentação, biossegurança e destino comercial antes de iniciar.'
  }
  ,
  {
    name: 'Bagre / Jundiá', latin: 'Rhamdia quelen',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Bagre%20negro%20o%20jundi%C3%A1.jpg?width=900', photoCredit: 'Wikimedia Commons · Bagre negro o jundiá',
    summary: 'Peixe de fundo de água doce nativo da América do Sul, conhecido no Sul do Brasil como jundiá e valorizado para consumo.',
    origin: 'Bacias hidrográficas da América do Sul, incluindo a região Sul do Brasil e áreas do Uruguai.',
    size: 'Pode atingir porte comercial; o tamanho depende da população, alimentação e sistema de criação.',
    temperature: 'Tolera condições sazonais do Sul; crescimento e alimentação variam com a temperatura.',
    ph: 'Manter água estável, com monitoramento de pH, alcalinidade e compostos nitrogenados.',
    hardness: 'Adapta-se a diferentes durezas quando a água é estável e de boa qualidade.',
    aquarium: 'Espécie de produção alimentar, não indicada para aquários pequenos. Criar em viveiros ou tanques dimensionados e bem oxigenados.',
    food: 'Onívoro com tendência carnívora; utilizar ração aquícola adequada à fase de crescimento.',
    behavior: 'Peixe de hábitos principalmente noturnos e associado ao fundo; pode consumir peixes menores se houver diferença de tamanho.',
    compatibility: 'Em produção, avaliar tamanho, densidade, alimentação e oxigênio. Não misturar sem planejamento com peixes pequenos.',
    reproduction: 'Reprodução sazonal; produção de alevinos depende de matrizes, manejo e técnicas apropriadas.',
    facts: 'Uma das opções regionais interessantes para piscicultura de água doce no Sul.',
    care: 'Monitorar oxigênio dissolvido, temperatura, amônia e nitrito. Evitar excesso de matéria orgânica e superlotação; verificar licenças locais.'
  },
  {
    name: 'Cascudo', latin: 'Hypostomus spp.',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Common%20pleco%28Hypostomus%20plecostomus%29%20%2864331%29.jpg?width=900', photoCredit: 'Motu purkait · Wikimedia Commons · CC BY-SA 3.0',
    summary: 'Peixe de fundo com placas ósseas e boca adaptada à sucção. O nome cascudo abrange diversas espécies.',
    origin: 'América do Sul; diferentes espécies ocorrem em rios e arroios da região.',
    size: 'Varia muito conforme a espécie; algumas permanecem pequenas e outras atingem grande porte.',
    temperature: 'Depende da espécie; respeitar a faixa natural da população escolhida.',
    ph: 'Manter parâmetros estáveis e compatíveis com a espécie identificada.',
    hardness: 'Varia conforme a espécie e a origem; evitar mudanças bruscas.',
    aquarium: 'Não assumir que todo cascudo serve para aquário ou produção. Identificar a espécie e considerar seu tamanho adulto e necessidades.',
    food: 'A dieta varia: algas, perifíton, vegetais, detritos e, em algumas espécies, outros alimentos. Nem todos comem apenas algas.',
    behavior: 'Muitos são bentônicos e podem ser territoriais, especialmente em espaços reduzidos.',
    compatibility: 'A compatibilidade depende da espécie, porte e território disponível.',
    reproduction: 'Varia entre espécies; algumas utilizam cavidades e tocas para desova.',
    facts: 'Cascudo é um nome popular amplo, não uma única espécie. A foto é ilustrativa de um representante do gênero Hypostomus.',
    care: 'Antes de qualquer criação comercial, identificar a espécie e confirmar regras ambientais, origem legal dos reprodutores e viabilidade de mercado.'
  },
  {
    name: 'Linguado', latin: 'Paralichthys orbignyanus',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Paralichthys%20orbignyanus.jpg?width=900', photoCredit: 'Wikimedia Commons · Paralichthys orbignyanus',
    summary: 'Peixe achatado de fundo, de interesse comercial no estuário do Prata e na costa do Atlântico Sul.',
    origin: 'Atlântico Sul ocidental, incluindo águas costeiras e estuarinas do Brasil, Uruguai e Argentina.',
    size: 'O porte varia conforme idade, ambiente e espécie.',
    temperature: 'Depende das condições costeiras e estuarinas; requer controle técnico em cultivo.',
    ph: 'Parâmetros devem considerar água salobra ou marinha, não os padrões de açudes de água doce.',
    hardness: 'Requer salinidade apropriada à espécie e à fase de vida.',
    aquarium: 'Não é espécie indicada para açudes comuns de água doce. Seu cultivo exige sistema marinho ou salobro especializado.',
    food: 'Carnívoro; alimentação formulada e manejo alimentar exigem conhecimento específico.',
    behavior: 'Peixe bentônico, permanece junto ao fundo e apresenta corpo adaptado à vida sobre o substrato.',
    compatibility: 'Não misturar em sistemas de água doce. Exige avaliação de salinidade, tamanho e comportamento.',
    reproduction: 'Reprodução e larvicultura exigem instalações e técnicas especializadas.',
    facts: 'Incluído por sua importância regional, mas não deve ser apresentado como peixe típico de cultivo em açudes de água doce.',
    care: 'Antes de investir, consultar instituições aquícolas e legislação local; não povoar açudes de água doce com esta espécie.'
  }
  ,
  {
    name: 'Peixe-rei', latin: 'Odontesthes bonariensis',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Odontesthes%20bonariensis.JPG?width=900', photoCredit: 'CHUCAO · CC BY-SA 3.0 · Wikimedia Commons',
    summary: 'Peixe nativo de água doce e salobra, conhecido na região Sul e importante na pesca de lagoas e ambientes associados.',
    origin: 'Bacia do Prata e sistemas lagunares do Sul do Brasil e Uruguai.',
    size: 'Porte variável; pode alcançar tamanho de interesse para pesca e consumo.',
    temperature: 'Adaptado a águas temperadas; tolerância depende da população e das condições locais.',
    ph: 'Manter água estável e monitorar pH, alcalinidade e compostos nitrogenados.',
    hardness: 'Acompanha as características do ambiente de origem; evitar mudanças bruscas.',
    aquarium: 'Não é indicado para aquários pequenos. Em açudes, avaliar origem legal, qualidade da água, disponibilidade de alimento e regras locais.',
    food: 'Predador de pequenos organismos aquáticos e peixes menores; dieta varia com o tamanho.',
    behavior: 'Nadador de águas abertas; pode consumir peixes pequenos e alevinos.',
    compatibility: 'Não presumir compatibilidade com lambaris ou alevinos. Avaliar tamanho e alimentação antes de manter com outras espécies.',
    reproduction: 'Desova em ambientes aquáticos com vegetação ou substratos adequados; o ciclo depende das condições locais.',
    facts: 'É conhecido como peixe-rei e ocorre em ambientes de água doce e salobra do Sul.',
    care: 'Não transferir peixes entre arroios, lagoas e açudes sem autorização. Confirmar identificação, origem e regras ambientais.'
  },
  {
    name: 'Traíra', latin: 'Hoplias malabaricus',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Hoplias_malabaricus.jpg?width=900', photoCredit: 'Wikimedia Commons · Hoplias malabaricus',
    summary: 'Peixe predador nativo, comum em arroios, banhados, lagoas e açudes de água doce.',
    origin: 'América do Sul, incluindo a região Sul do Brasil e o Uruguai.',
    size: 'Pode ultrapassar 40 cm; o porte depende do ambiente e da disponibilidade de alimento.',
    temperature: 'Resiste a variações sazonais típicas de águas continentais da região.',
    ph: 'Manter qualidade e estabilidade da água, monitorando pH e compostos nitrogenados.',
    hardness: 'Tolera condições variadas de água doce, desde que adequadas e estáveis.',
    aquarium: 'Não indicada para aquários comunitários. Em açudes, considerar seu comportamento predador e a finalidade do povoamento.',
    food: 'Carnívora; consome peixes, crustáceos e outros animais aquáticos.',
    behavior: 'Predadora e territorial; pode reduzir populações de peixes menores.',
    compatibility: 'Não misturar sem planejamento com peixe-rei pequeno, lambaris, alevinos ou outras espécies de porte inferior.',
    reproduction: 'Constrói ninhos em áreas rasas; o macho pode proteger ovos e larvas.',
    facts: 'É uma das espécies nativas mais conhecidas na pesca de água doce do Sul.',
    care: 'Considerar impacto sobre a fauna do açude e não realizar solturas em ambientes naturais.'
  },
  {
    name: 'Pintado / Mandi', latin: 'Pimelodus maculatus',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Pimelodus_maculatus.jpg?width=900', photoCredit: 'Wikimedia Commons · Pimelodus maculatus',
    summary: 'Bagre nativo de água doce, conhecido também como mandi-pintado, encontrado em rios e arroios.',
    origin: 'Bacias do Paraná, Paraguai e Uruguai e outros sistemas da América do Sul.',
    size: 'Geralmente de porte médio; tamanho varia conforme a população e o ambiente.',
    temperature: 'Adaptado às variações sazonais de águas continentais.',
    ph: 'Manter parâmetros estáveis e acompanhar amônia, nitrito e oxigênio.',
    hardness: 'Tolerância variável; priorizar água estável e de boa qualidade.',
    aquarium: 'Não indicado para aquários pequenos. Em açudes, avaliar disponibilidade de alimento, oxigênio e origem legal dos peixes.',
    food: 'Onívoro com tendência oportunista; consome invertebrados e outros alimentos disponíveis no fundo.',
    behavior: 'Peixe associado ao fundo; pode consumir organismos e peixes pequenos.',
    compatibility: 'Avaliar tamanho e competição alimentar. Não presumir compatibilidade com peixes muito pequenos.',
    reproduction: 'A reprodução ocorre em ambientes naturais com condições hidrológicas adequadas; cultivo requer manejo especializado.',
    facts: 'O nome pintado pode designar peixes diferentes em outras regiões; aqui o perfil representa o mandi-pintado Pimelodus maculatus.',
    care: 'Identificar corretamente a espécie antes de povoar ou comercializar e verificar as regras ambientais locais.'
  },
  {
    name: 'Cará', latin: 'Geophagus brasiliensis',
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Geophagus_brasiliensis.jpg?width=900', photoCredit: 'Wikimedia Commons · Geophagus brasiliensis',
    summary: 'Ciclídeo nativo de água doce, comum em lagoas, arroios e ambientes de águas calmas do Sul.',
    origin: 'Leste e Sul do Brasil e bacias costeiras próximas, com ocorrência em sistemas da região Sul.',
    size: 'Em geral pode alcançar cerca de 15–20 cm, conforme ambiente e população.',
    temperature: 'Adaptado a águas subtropicais; evitar mudanças bruscas de temperatura.',
    ph: 'Manter pH estável e compatível com a água de origem.',
    hardness: 'Adapta-se a diferentes condições de água doce, desde que estáveis.',
    aquarium: 'Pode ser mantido em aquário espaçoso e estruturado, mas não em aquários pequenos; em açudes, considerar reprodução e competição.',
    food: 'Onívoro; consome pequenos invertebrados, matéria orgânica e alimentos variados.',
    behavior: 'Pode defender território, especialmente durante a reprodução; remexe o substrato ao procurar alimento.',
    compatibility: 'Evitar mistura automática com peixes pequenos ou muito tranquilos; observar disputas territoriais.',
    reproduction: 'Forma pares e pode proteger ovos e filhotes; reprodução pode ocorrer em ambientes de água doce adequados.',
    facts: 'Conhecido como cará ou acará, é um peixe nativo bastante reconhecido no Sul.',
    care: 'Oferecer abrigo e espaço. Não soltar exemplares em ambientes naturais sem autorização.'
  }
];

function nextRecurringDate(value, recurrence) {
  const now = new Date();
  const scheduled = value ? new Date(value) : now;
  const date = scheduled > now ? scheduled : now;
  if (recurrence === 'daily') date.setDate(date.getDate() + 1);
  else if (recurrence === 'weekly') date.setDate(date.getDate() + 7);
  else if (recurrence === 'monthly') {
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + 1);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
  }
  return date.toISOString();
}

function readStore(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}


const compatibilityCatalog = [
  { name: 'Tilápia-do-nilo', group: 'piscicultura', note: 'Peixe de produção alimentar; criar em sistema aquícola dimensionado, não em aquário comunitário.' },
  { name: 'Tilápia vermelha', group: 'piscicultura', note: 'Linhagens/híbridos de produção; confirmar origem e requisitos com fornecedor.' },
  { name: 'Bagre / Jundiá', group: 'piscicultura', note: 'Peixe de fundo de água doce; criação alimentar em sistema dimensionado.' },
  { name: 'Peixe-rei', group: 'nativos-sul', note: 'Peixe nativo de águas doces e salobras; pode predar peixes pequenos e alevinos.' },
  { name: 'Traíra', group: 'nativos-sul', note: 'Predador nativo; não misturar sem planejamento com espécies pequenas.' },
  { name: 'Pintado / Mandi', group: 'nativos-sul', note: 'Mandi-pintado (Pimelodus maculatus); peixe de fundo, identificar corretamente.' },
  { name: 'Cará', group: 'nativos-sul', note: 'Ciclídeo nativo; pode defender território durante a reprodução.' },
  { name: 'Cascudo', group: 'piscicultura', note: 'Identificar a espécie antes de considerar cultivo ou comercialização.' },
  { name: 'Linguado', group: 'piscicultura', note: 'Peixe marinho/salobro; não indicado para açudes comuns de água doce.' },
  { name: 'Carpa comum', group: 'piscicultura', note: 'Grande porte; indicada para viveiros e sistemas de produção, não para aquários pequenos.' },
  { name: 'Carpa koi', group: 'ornamental-grande', note: 'Variedade ornamental de grande porte; exige lago amplo e filtragem robusta.' },
  { name: 'Carpa capim', group: 'piscicultura', note: 'Herbívora e de grande porte; exige viveiro e manejo ambiental responsável.' },
  { name: 'Guppy', group: 'viviparos', note: 'Pequeno e pacífico; pode sofrer com peixes que mordem nadadeiras.' },
  { name: 'Platy', group: 'viviparos', note: 'Pacífico e ativo; prefere água de moderadamente dura a dura.' },
  { name: 'Espada', group: 'viviparos', note: 'Ativo e pode crescer bastante; precisa de espaço para nadar.' },
  { name: 'Molinésia', group: 'viviparos', note: 'Prefere água mineralizada; algumas variedades ficam maiores.' },
  { name: 'Betta', group: 'betta', note: 'Pode ser territorial; a opção mais segura costuma ser mantê-lo sozinho.' }
];

function normalizeFishName(value) {
  return String(value || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().trim();
}

function compareFishCompatibility(first, second) {
  const a = compatibilityCatalog.find(item => normalizeFishName(item.name) === normalizeFishName(first));
  const b = compatibilityCatalog.find(item => normalizeFishName(item.name) === normalizeFishName(second));
  if (!a || !b) return { level: 'unknown', title: 'Precisa de pesquisa', detail: 'Ainda não temos dados suficientes para avaliar esta combinação. Pesquise as necessidades das duas espécies antes de juntá-las.' };
  if (a.name === b.name) return { level: 'caution', title: 'Atenção à população', detail: 'A mesma espécie pode conviver, mas confira proporção entre sexos, espaço, quantidade e comportamento dos indivíduos.' };
  if (a.group === 'betta' || b.group === 'betta') return { level: 'caution', title: 'Compatibilidade incerta', detail: 'Betta pode atacar ou ser incomodado por outros peixes. A convivência não é garantida; observe o indivíduo e tenha um aquário separado preparado. Evite especialmente peixes de nadadeiras longas ou que mordam nadadeiras.' };
  if (a.group === 'viviparos' && b.group === 'viviparos') return { level: 'good', title: 'Em geral compatíveis', detail: 'Esses vivíparos costumam conviver quando têm espaço, água estável e parâmetros semelhantes. Considere o tamanho adulto, a proporção entre sexos e o aumento da população.' };
  return { level: 'unknown', title: 'Precisa de pesquisa', detail: 'Não há dados suficientes para uma recomendação segura.' };
}

function CompatibilityWishlist({ userId, tanks, fishList }) {
  const legacyKey = 'aquaprofish-wishlist-' + userId;
  const migrationKey = legacyKey + '-cloud-migrated';
  const [wishlist, setWishlist] = useState([]);
  const [selectedTankId, setSelectedTankId] = useState(tanks[0]?.id || '');
  const [compareSpecies, setCompareSpecies] = useState('Guppy');
  const [compareCustomSpecies, setCompareCustomSpecies] = useState('');
  const [wishSpecies, setWishSpecies] = useState('Guppy');
  const [wishCustomSpecies, setWishCustomSpecies] = useState('');
  const [wishNote, setWishNote] = useState('');
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [wishlistSaving, setWishlistSaving] = useState(false);
  const [syncMessage, setSyncMessage] = useState('Conectando à sincronização…');

  function mapCloudWish(row) {
    return { id: row.id, species: row.species, note: row.note || '', createdAt: row.created_at };
  }

  async function loadCloudWishlist(showLoading = false) {
    if (showLoading) setWishlistLoading(true);
    const { data, error } = await supabase
      .from('wishlist_fish')
      .select('id,species,note,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;

    let rows = data || [];
    if (!localStorage.getItem(migrationKey)) {
      const legacy = readStore(legacyKey, []);
      if (rows.length === 0 && legacy.length) {
        const imported = legacy
          .filter(item => item?.species)
          .map(item => ({
            user_id: userId,
            species: String(item.species).slice(0, 120),
            note: String(item.note || '').slice(0, 1000) || null,
            created_at: item.createdAt || new Date().toISOString()
          }));
        if (imported.length) {
          const { data: inserted, error: insertError } = await supabase
            .from('wishlist_fish')
            .insert(imported)
            .select('id,species,note,created_at');
          if (insertError) throw insertError;
          rows = inserted || [];
        }
      }
      localStorage.setItem(migrationKey, '1');
    }
    setWishlist(rows.map(mapCloudWish));
    setSyncMessage('Sincronizada com sua conta');
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        await loadCloudWishlist(true);
      } catch (error) {
        if (active) setSyncMessage('Não foi possível sincronizar. Verifique sua conexão e tente novamente.');
      } finally {
        if (active) setWishlistLoading(false);
      }
    }
    initialize();

    const channel = supabase
      .channel('wishlist-fish-' + userId)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'wishlist_fish',
        filter: 'user_id=eq.' + userId
      }, async () => {
        try { await loadCloudWishlist(false); } catch {}
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    if (!tanks.some(tank => String(tank.id) === String(selectedTankId))) {
      setSelectedTankId(tanks[0]?.id || '');
    }
  }, [tanks, selectedTankId]);

  const selectedTank = tanks.find(tank => String(tank.id) === String(selectedTankId));
  const currentFish = fishList.filter(fish => String(fish.aquariumId) === String(selectedTankId));
  const selectedName = compareSpecies === 'Outro' ? compareCustomSpecies.trim() : compareSpecies;
  const wishName = wishSpecies === 'Outro' ? wishCustomSpecies.trim() : wishSpecies;
  const comparisons = currentFish.map(fish => ({
    fish,
    result: compareFishCompatibility(selectedName, fish.species)
  }));

  async function addWish(event) {
    event.preventDefault();
    if (!wishName || wishlistSaving) return;
    setWishlistSaving(true);
    setSyncMessage('Salvando na nuvem…');
    const { data, error } = await supabase
      .from('wishlist_fish')
      .insert({
        user_id: userId,
        species: wishName.slice(0, 120),
        note: wishNote.trim().slice(0, 1000) || null
      })
      .select('id,species,note,created_at')
      .single();
    setWishlistSaving(false);
    if (error) {
      setSyncMessage('Não foi possível salvar. Tente novamente.');
      return;
    }
    setWishlist(current => [mapCloudWish(data), ...current.filter(item => item.id !== data.id)]);
    setSyncMessage('Salvo e sincronizado com sua conta');
    setWishNote('');
    setWishCustomSpecies('');
    setWishSpecies('Guppy');
  }

  async function removeWish(id) {
    const previous = wishlist;
    setWishlist(current => current.filter(item => item.id !== id));
    const { error } = await supabase
      .from('wishlist_fish')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) {
      setWishlist(previous);
      setSyncMessage('Não foi possível remover. Tente novamente.');
    } else {
      setSyncMessage('Alteração sincronizada com sua conta');
    }
  }

  return (
    <section className="compatibility-layout">
      <article className="panel compatibility-intro">
        <div className="compatibility-intro-icon"><HeartPulse size={25}/></div>
        <div><span className="eyebrow">FERRAMENTA DO AQUARISTA</span><h2>Antes de colocar um novo peixe, confira!</h2><p>Compare o peixe que deseja adquirir com os habitantes do aquário e veja os principais cuidados.</p></div>
      </article>

      <section className="panel compatibility-panel">
        <div className="panel-heading"><div><h3><Fish size={19}/> Verificar compatibilidade</h3><p>Use os peixes já cadastrados no aquário escolhido.</p></div></div>
        <div className="compatibility-controls">
          <label className="field"><span>Aquário que já possui</span><select value={selectedTankId} onChange={event => setSelectedTankId(event.target.value)}><option value="">Selecione um aquário</option>{tanks.map(tank => <option key={tank.id} value={tank.id}>{tank.name}</option>)}</select></label>
          <label className="field"><span>Peixe que deseja adicionar</span><select value={compareSpecies} onChange={event => setCompareSpecies(event.target.value)}>{compatibilityCatalog.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}<option value="Outro">Outra espécie</option></select></label>
          {compareSpecies === 'Outro' && <label className="field"><span>Nome da espécie</span><input value={compareCustomSpecies} onChange={event => setCompareCustomSpecies(event.target.value)} placeholder="Digite o nome do peixe"/></label>}
        </div>
        {!selectedTank ? <p className="note">Cadastre um aquário e seus peixes em “Aquários” e “Meus peixes” para fazer a comparação.</p> :
          currentFish.length ? <div className="compatibility-results"><div className="compatibility-existing"><strong>{selectedTank.name}</strong><span>{currentFish.reduce((sum, fish) => sum + Number(fish.count || 1), 0)} peixe(s) cadastrado(s)</span></div>
            {comparisons.map(({ fish, result }, index) => <article className={'compatibility-result ' + result.level} key={fish.id || index}><div><strong>{selectedName || 'Novo peixe'} + {fish.species}</strong><span className="compatibility-status">{result.title}</span></div><p>{result.detail}</p><small>Cadastro: {fish.name} · {fish.count} indivíduo(s)</small></article>)}
          </div> : <div className="compatibility-empty"><Fish size={22}/><p>Este aquário ainda não tem peixes cadastrados. Cadastre os habitantes para comparar a compatibilidade.</p></div>}
        <p className="compatibility-disclaimer">A avaliação é orientativa, não uma garantia. Temperatura, pH, dureza, tamanho adulto, litragem, sexo, temperamento e qualidade da água precisam ser considerados. Faça introduções com acompanhamento e tenha um plano para separar os peixes.</p>
      </section>

      <section className="panel wishlist-panel">
        <div className="panel-heading"><div><h3><Heart size={19}/> Lista de desejos</h3><p>Seus peixes desejados acompanham sua conta em todos os dispositivos.</p></div><span className="count-label">{wishlist.length} salvo(s)</span></div>
        <form className="wishlist-form" onSubmit={addWish}>
          <label className="field"><span>Peixe desejado</span><select value={wishSpecies} onChange={event => setWishSpecies(event.target.value)}>{compatibilityCatalog.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}<option value="Outro">Outra espécie</option></select></label>
          {wishSpecies === 'Outro' && <label className="field"><span>Nome da espécie</span><input value={wishCustomSpecies} onChange={event => setWishCustomSpecies(event.target.value)} placeholder="Digite o nome do peixe"/></label>}
          <label className="field"><span>Observações (opcional)</span><input value={wishNote} onChange={event => setWishNote(event.target.value)} placeholder="Ex.: procurar variedade, preço ou tamanho"/></label>
          <button className="primary-button" type="submit" disabled={!wishName || wishlistSaving}>{wishlistSaving ? 'Salvando…' : <><Plus size={17}/> Adicionar à lista</>}</button>
        </form>
        {wishlistLoading ? <p className="note">Carregando sua lista sincronizada…</p> : wishlist.length ? <div className="wishlist-list">{wishlist.map(item => <article className="wishlist-item" key={item.id}><div className="wishlist-fish-icon"><Fish size={18}/></div><div className="wishlist-item-copy"><strong>{item.species}</strong>{item.note && <small>{item.note}</small>}<small>Adicionado em {new Date(item.createdAt).toLocaleDateString('pt-BR')}</small></div><button type="button" className="danger-icon-button" aria-label={'Remover ' + item.species + ' da lista'} onClick={() => removeWish(item.id)}><Trash2 size={16}/></button></article>)}</div> : <Empty title="Sua lista está vazia" text="Adicione aqui os peixes que gostaria de ter no futuro."/>}
        <p className="note wishlist-sync-status"><span className="sync-dot"/> {syncMessage} · seus dados são privados e só você pode acessá-los.</p>
      </section>
    </section>
  );
}

function Dashboard({ user, onSignOut }) {
  const displayName = user?.user_metadata?.display_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'Aquarista';
  const avatarInitial = String(displayName).trim().charAt(0).toUpperCase() || 'A';
  const [section, setSectionState] = useState('Início');

  // Cada tela visitada entra no histórico para que Voltar desfaça
  // exatamente o último passo da navegação.
  function setSection(nextSection) {
    const next = typeof nextSection === 'function' ? nextSection(section) : nextSection;
    if (next === section && !selectedSpecies) return;
    const depth = Number(window.history.state?.aquaprofishDepth || 0) + 1;
    window.history.pushState({
      aquaprofish: true,
      aquaprofishDepth: depth,
      section: next,
      species: null
    }, '', window.location.href);
    setSectionState(next);
    setSelectedSpecies(null);
  }

  function openSpeciesDetail(species) {
    const depth = Number(window.history.state?.aquaprofishDepth || 0) + 1;
    window.history.pushState({
      aquaprofish: true,
      aquaprofishDepth: depth,
      section,
      species: species.name
    }, '', window.location.href);
    setSelectedSpecies(species);
  }


  const [tanks, setTanks] = useState(initialTanks);
  const [selectedTankId, setSelectedTankId] = useState('');
  const [fishList, setFishList] = useState(initialFish);
  const [tasks, setTasks] = useState(initialTasks);
  const [waterTests, setWaterTests] = useState([]);
  const [volumeCalc, setVolumeCalc] = useState({ length: '60', width: '30', height: '35', displacement: '10' });
  const [stockCalc, setStockCalc] = useState({ aquariumId: '', volume: '70', count: '5', averageLength: '4' });
  const [doseCalc, setDoseCalc] = useState({ aquariumId: '', volume: '70', rate: '5', rateVolume: '100' });
  const [breedingBatches, setBreedingBatches] = useState([]);
  const [fryObservations, setFryObservations] = useState([]);
  const [healthRecords, setHealthRecords] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [equipmentMaintenance, setEquipmentMaintenance] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [photoEntries, setPhotoEntries] = useState([]);
  const [selectedJournalPhoto, setSelectedJournalPhoto] = useState(null);
  const [selectedCommunityPhoto, setSelectedCommunityPhoto] = useState(null);
  const [photoUploadBusy, setPhotoUploadBusy] = useState(false);
  const [waterForm, setWaterForm] = useState({ aquariumId: '', testedAt: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16), temperature: '', ph: '', ammonia: '', nitrite: '', nitrate: '', notes: '' });
  const [phPhotoPreview, setPhPhotoPreview] = useState('');
  const [phPhotoResult, setPhPhotoResult] = useState(null);
  const [phPhotoError, setPhPhotoError] = useState('');
  useEffect(() => () => { if (phPhotoPreview) URL.revokeObjectURL(phPhotoPreview); }, [phPhotoPreview]);
  const [posts, setPosts] = useState(initialPosts);
  const [dataLoading, setDataLoading] = useState(true);
  const [saveError, setSaveError] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [likeBusy, setLikeBusy] = useState({});
  const [pixCopied, setPixCopied] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [availableVersion, setAvailableVersion] = useState('');
  const [updateCheckMessage, setUpdateCheckMessage] = useState('');
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationHistoryKey = 'aquaprofishNotificationHistory-' + (user?.id || 'guest');
  const [notificationHistory, setNotificationHistory] = useState(() => readStore('aquaprofishNotificationHistory-' + (user?.id || 'guest'), []));
  const [cloudAnnouncements, setCloudAnnouncements] = useState([]);
  const [taskRemindersEnabled, setTaskRemindersEnabled] = useState(() => readStore('aquaprofishTaskRemindersEnabled', true));
  const [feedingRemindersEnabled, setFeedingRemindersEnabled] = useState(() => readStore('aquaprofishFeedingRemindersEnabled', true));
  const [feedingReminderTimes, setFeedingReminderTimes] = useState(() => readStore('aquaprofishFeedingReminderTimes', { morning: true, afternoon: true, evening: true }));
  // Avisos de atualização só aparecem enquanto a versão publicada for superior à instalada.
  const historyNotifications = [...cloudAnnouncements, ...notificationHistory]
    .filter(item => item.type !== 'update' || (item.version && isVersionNewer(item.version, APP_VERSION)))
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 30);

  useEffect(() => {
    try {
      localStorage.setItem(notificationHistoryKey, JSON.stringify(notificationHistory.slice(0, 30)));
    } catch (error) {
      console.warn('AquaProFish: não foi possível salvar o histórico de notificações:', error);
    }
  }, [notificationHistoryKey, notificationHistory]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    async function loadCloudAnnouncements() {
      const [announcementsResult, dismissalsResult] = await Promise.all([
        supabase.from('app_announcements')
          .select('id,title,message,type,version,created_at')
          .eq('active', true)
          .order('created_at', { ascending: false })
          .limit(30),
        supabase.from('app_announcement_dismissals')
          .select('announcement_id')
          .eq('user_id', user.id)
      ]);

      if (announcementsResult.error || dismissalsResult.error) {
        throw announcementsResult.error || dismissalsResult.error;
      }

      const dismissedIds = new Set((dismissalsResult.data || []).map(item => item.announcement_id));
      const visible = (announcementsResult.data || [])
        .filter(item => !dismissedIds.has(item.id))
        .map(item => ({
          id: item.id,
          type: item.type || 'announcement',
          version: item.version || '',
          title: item.title,
          message: item.message,
          createdAt: item.created_at,
          cloud: true
        }));

      if (active) setCloudAnnouncements(visible);
    }

    loadCloudAnnouncements().catch(error => {
      if (active) console.warn('AquaProFish: não foi possível sincronizar os avisos:', error);
    });

    const channel = supabase
      .channel('app-announcements-' + user.id)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'app_announcements'
      }, () => {
        loadCloudAnnouncements().catch(error => console.warn('AquaProFish: falha ao atualizar avisos:', error));
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'app_announcement_dismissals',
        filter: 'user_id=eq.' + user.id
      }, () => {
        loadCloudAnnouncements().catch(error => console.warn('AquaProFish: falha ao atualizar avisos dispensados:', error));
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  async function dismissHistoryNotification(id) {
    const isCloudAnnouncement = cloudAnnouncements.some(item => item.id === id);
    if (!isCloudAnnouncement) {
      setNotificationHistory(current => current.filter(item => item.id !== id));
      return;
    }

    const previous = cloudAnnouncements;
    setCloudAnnouncements(current => current.filter(item => item.id !== id));
    const { error } = await supabase
      .from('app_announcement_dismissals')
      .insert({ user_id: user.id, announcement_id: id });

    if (error) {
      setCloudAnnouncements(previous);
      console.warn('AquaProFish: não foi possível dispensar o aviso na nuvem:', error);
    }
  }
  const [confirmDialog, setConfirmDialog] = useState(null);
  const confirmResolver = useRef(null);

  // A central de lembretes deve listar TODAS as rotinas ainda não concluídas,
  // inclusive as que não têm prazo definido. Assim, nenhuma tarefa pendente fica invisível.
  const taskNotifications = tasks
    .filter(task => !task.done)
    .map(task => {
      const due = task.dueDate ? new Date(task.dueDate) : null;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dueDay = due && !Number.isNaN(due.getTime()) ? new Date(due) : null;
      if (dueDay) dueDay.setHours(0, 0, 0, 0);
      const days = dueDay ? Math.round((dueDay.getTime() - today.getTime()) / 86400000) : null;
      return { ...task, due, days };
    })
    .sort((a, b) => {
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due - b.due;
    });

  function confirmAction(message) {
    return new Promise(resolve => {
      confirmResolver.current = resolve;
      setConfirmDialog(message);
    });
  }

  function finishConfirmation(confirmed) {
    const resolve = confirmResolver.current;
    confirmResolver.current = null;
    setConfirmDialog(null);
    if (resolve) resolve(confirmed);
  }

  useEffect(() => {
    // Verifica atualizações ao entrar e sempre que o app volta ao primeiro plano.
    let active = true;
    let checking = false;
    let appStateListener = null;

    async function checkForUpdates() {
      if (!active || checking) return;
      checking = true;
      setCheckingUpdate(true);
      setUpdateCheckMessage('');
      try {
        const response = await fetch('https://api.github.com/repos/andrino0/AquaProFish/releases/tags/apk-latest', {
          headers: { Accept: 'application/vnd.github+json' },
          cache: 'no-store'
        });
        if (!response.ok) throw new Error('Não foi possível consultar a versão mais recente.');
        const release = await response.json();
        const hasApk = (release.assets || []).some(asset => asset.name === 'AquaProFish.apk' && asset.state === 'uploaded');
        if (!hasApk) throw new Error('O APK mais recente ainda não está disponível para download.');
        const versionText = String(release.body || '').match(/Versão: ([0-9.]+)/i);
        const latest = versionText?.[1] || '';
        const newer = latest && isVersionNewer(latest, APP_VERSION);
        if (active) {
          setAvailableVersion(newer ? latest : '');
          setUpdateCheckMessage(newer ? '' : 'Você já está usando a versão mais recente.');
          setNotificationHistory(current => {
            // Remove avisos de versões já instaladas ou superadas.
            const withoutResolvedUpdates = current.filter(item =>
              item.type !== 'update' || (item.version && isVersionNewer(item.version, APP_VERSION))
            );
            if (!newer) return withoutResolvedUpdates;
            if (withoutResolvedUpdates.some(item => item.id === 'update-' + latest)) return withoutResolvedUpdates;
            return [{
              id: 'update-' + latest,
              type: 'update',
              version: latest,
              title: 'AquaProFish ' + latest + ' publicado',
              message: 'Uma nova versão está disponível para baixar.',
              createdAt: new Date().toISOString()
            }, ...withoutResolvedUpdates].slice(0, 30);
          });
        }
      } catch (error) {
        if (active) setUpdateCheckMessage('Não foi possível verificar agora. Tente novamente mais tarde.');
      } finally {
        checking = false;
        if (active) setCheckingUpdate(false);
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkForUpdates();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', state => {
        if (state.isActive) checkForUpdates();
      }).then(listener => {
        if (active) appStateListener = listener;
        else listener.remove();
      }).catch(error => console.warn('AquaProFish: não foi possível acompanhar o retorno ao app:', error));
    }

    checkForUpdates();
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      appStateListener?.remove();
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase.channel('aquaprofish:community:online', {
      config: { private: true }
    });
    channel.on('presence', { event: 'sync' }, () => {
      const current = Object.values(channel.presenceState()).flat();
      const uniqueUsers = new Map();
      current.forEach(person => {
        if (person.user_id) uniqueUsers.set(person.user_id, person);
      });
      setOnlineUsers(Array.from(uniqueUsers.values()).sort((a, b) =>
        String(a.display_name || '').localeCompare(String(b.display_name || ''), 'pt-BR')
      ));
    });
    channel.subscribe(async status => {
      if (status === 'SUBSCRIBED') {
        const displayName = user.user_metadata?.display_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Aquarista';
        const { error } = await channel.track({
          user_id: user.id,
          display_name: String(displayName).slice(0, 80),
          online_at: new Date().toISOString()
        });
        if (error) console.error('Não foi possível atualizar presença:', error);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.error('Erro na presença online do AquaProFish:', status);
      }
    });
    return () => {
      setOnlineUsers([]);
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    try { localStorage.setItem('aquaprofishTaskRemindersEnabled', JSON.stringify(taskRemindersEnabled)); } catch {}
  }, [taskRemindersEnabled]);

  useEffect(() => {
    try { localStorage.setItem('aquaprofishFeedingRemindersEnabled', JSON.stringify(feedingRemindersEnabled)); } catch {}
  }, [feedingRemindersEnabled]);

  useEffect(() => {
    try { localStorage.setItem('aquaprofishFeedingReminderTimes', JSON.stringify(feedingReminderTimes)); } catch {}
  }, [feedingReminderTimes]);

  useEffect(() => {
    if (!user?.id || !Capacitor.isNativePlatform()) return;
    let active = true;
    (async () => {
      try {
        if (!feedingRemindersEnabled) {
          const pending = await LocalNotifications.getPending();
          const remindersToCancel = (pending.notifications || [])
            .filter(notification => notification.extra?.aquaprofishFeedingReminder)
            .map(notification => ({ id: notification.id }));
          if (remindersToCancel.length) await LocalNotifications.cancel({ notifications: remindersToCancel });
          console.info('AquaProFish: lembretes de alimentação desativados.');
          return;
        }
        let permission = await LocalNotifications.checkPermissions();
        if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
        if (!active || permission.display !== 'granted') return;

        const pending = await LocalNotifications.getPending();
        const oldFeedingReminders = (pending.notifications || [])
          .filter(notification => notification.extra?.aquaprofishFeedingReminder)
          .map(notification => ({ id: notification.id }));
        if (oldFeedingReminders.length) await LocalNotifications.cancel({ notifications: oldFeedingReminders });

        const reminders = [
          { key: 'morning', hour: 10, id: 920001 },
          { key: 'afternoon', hour: 16, id: 920002 },
          { key: 'evening', hour: 21, id: 920003 }
        ].filter(item => feedingReminderTimes[item.key] !== false).map(({ hour, id }) => ({
          id,
          title: 'Lembrete do AquaProFish',
          body: 'Não esqueça de alimentar seus peixes 🐟, eles te amam!!!',
          schedule: { on: { hour, minute: 0 }, repeats: true, allowWhileIdle: true },
          extra: { aquaprofishFeedingReminder: true, reminderHour: hour }
        }));
        if (active) await LocalNotifications.schedule({ notifications: reminders });
        console.info('AquaProFish: lembretes diários de alimentação configurados:', reminders.map(item => item.schedule.on.hour));
      } catch (error) {
        console.warn('AquaProFish: não foi possível configurar os lembretes de alimentação:', error);
      }
    })();
    return () => { active = false; };
  }, [user?.id, feedingRemindersEnabled, feedingReminderTimes]);

  useEffect(() => {
    if (!user?.id || !Capacitor.isNativePlatform()) return;
    let active = true;
    (async () => {
      try {
        if (!taskRemindersEnabled) {
          const pending = await LocalNotifications.getPending();
          const remindersToCancel = (pending.notifications || [])
            .filter(notification => notification.extra?.aquaprofishTaskReminder)
            .map(notification => ({ id: notification.id }));
          if (remindersToCancel.length) await LocalNotifications.cancel({ notifications: remindersToCancel });
          console.info('AquaProFish: lembretes locais desativados pelo usuário.');
          return;
        }
        let permission = await LocalNotifications.checkPermissions();
        if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
        if (!active || permission.display !== 'granted') return;

        const pending = await LocalNotifications.getPending();
        const oldTaskReminders = (pending.notifications || [])
          .filter(notification => notification.extra?.aquaprofishTaskReminder)
          .map(notification => ({ id: notification.id }));
        if (oldTaskReminders.length) await LocalNotifications.cancel({ notifications: oldTaskReminders });

        const now = new Date();
        const horizon = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
        const reminders = tasks
          .filter(task => !task.done && task.dueDate)
          .map(task => {
            const at = new Date(task.dueDate);
            if (Number.isNaN(at.getTime())) return null;
            if (at.getHours() === 0 && at.getMinutes() === 0) at.setHours(9, 0, 0, 0);
            if (at <= now || at > horizon) return null;
            let hash = 0;
            for (const character of String(task.id)) hash = ((hash << 5) - hash + character.charCodeAt(0)) | 0;
            const id = (Math.abs(hash) % 2000000000) + 1;
            const category = taskCategories.find(item => item.value === task.category)?.label || 'Cuidado do aquário';
            return {
              id,
              title: 'AquaProFish: ' + category,
              body: 'Está na hora de: ' + task.title,
              schedule: { at },
              extra: { aquaprofishTaskReminder: true, taskId: String(task.id) }
            };
          })
          .filter(Boolean)
          .slice(0, 50);
        if (active && reminders.length) await LocalNotifications.schedule({ notifications: reminders });
        console.info('AquaProFish: lembretes locais agendados:', reminders.length);
      } catch (error) {
        console.warn('AquaProFish: não foi possível agendar os lembretes locais:', error);
      }
    })();
    return () => { active = false; };
  }, [user?.id, tasks, taskRemindersEnabled]);

  useEffect(() => {
    let active = true;
    async function loadWorkspace(showLoading = true) {
      if (showLoading) setDataLoading(true);
      const [tankResult, fishResult, taskResult, postResult, profileResult, likeResult, commentResult, waterResult, breedingResult, fryResult, healthResult, equipmentResult, expenseResult, photoJournalResult, maintenanceResult] = await Promise.all([
        supabase.from('aquariums').select('*').order('created_at', { ascending: false }),
        supabase.from('fish').select('*').order('created_at', { ascending: false }),
        supabase.from('tasks').select('*').order('created_at', { ascending: false }),
        supabase.from('posts').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id,display_name'),
        supabase.from('post_likes').select('post_id,user_id'),
        supabase.from('post_comments').select('*').order('created_at', { ascending: true }),
        supabase.from('water_tests').select('*').order('tested_at', { ascending: false }),
        supabase.from('breeding_batches').select('*').order('birth_date', { ascending: false }),
        supabase.from('fry_observations').select('*').order('observed_at', { ascending: false }),
        supabase.from('health_records').select('*').order('recorded_at', { ascending: false }),
        supabase.from('equipment').select('*').order('created_at', { ascending: false }),
        supabase.from('expenses').select('*').order('spent_at', { ascending: false }),
        supabase.from('photo_journal').select('*').order('taken_at', { ascending: false }),
        supabase.from('equipment_maintenance').select('*').order('maintained_at', { ascending: false })
      ]);
      const failure = tankResult.error || fishResult.error || taskResult.error || postResult.error || profileResult.error || likeResult.error || commentResult.error || waterResult.error || breedingResult.error || fryResult.error || healthResult.error || equipmentResult.error || expenseResult.error || photoJournalResult.error || maintenanceResult.error;
      if (failure) {
        console.error('Erro ao carregar dados do AquaProFish:', failure);
        if (active) setSaveError('Não foi possível carregar todos os dados. Verifique sua conexão e tente atualizar.');
      } else if (active) {
        const dbTanks = tankResult.data || [];
        const dbFish = fishResult.data || [];
        setTanks(dbTanks.map(t => ({
          id: t.id, name: t.name,
          volume: t.volume_label || (t.volume_liters ? `${t.volume_liters} L` : 'Não informado'),
          temperature: t.temperature || '—', ph: t.ph || '—',
          fish: dbFish.filter(f => f.aquarium_id === t.id).reduce((n, f) => n + Number(f.quantity || 0), 0),
          status: t.status || 'Novo'
        })));
        setFishList(dbFish.map(f => ({
          id: f.id, aquariumId: f.aquarium_id || '', name: f.name, species: f.species || 'Espécie não informada',
          tank: dbTanks.find(t => t.id === f.aquarium_id)?.name || 'Sem aquário',
          count: f.quantity || 1
        })));
        setTasks((taskResult.data || []).map(t => ({ id: t.id, title: t.title, detail: t.detail || '', dueDate: t.due_date || '', recurrence: t.recurrence || 'none', generatedFrom: t.generated_from || null, category: t.category || 'other', aquariumId: t.aquarium_id || '', done: t.completed })));
        const profiles = profileResult.data || [];
        const likes = likeResult.data || [];
        const comments = commentResult.data || [];
        setPosts((postResult.data || []).map(p => ({
          id: p.id, userId: p.user_id, author: profiles.find(profile => profile.id === p.user_id)?.display_name || 'Aquarista',
          time: new Date(p.created_at).toLocaleString('pt-BR'), text: p.content, imageUrl: p.image_url || '',
          likes: likes.filter(like => like.post_id === p.id).length,
          likedByMe: likes.some(like => like.post_id === p.id && like.user_id === user.id),
          comments: comments.filter(comment => comment.post_id === p.id).map(comment => ({
            id: comment.id, userId: comment.user_id,
            author: profiles.find(profile => profile.id === comment.user_id)?.display_name || (comment.user_id === user.id ? (user.user_metadata?.display_name || 'Você') : 'Aquarista'),
            text: comment.content, time: new Date(comment.created_at).toLocaleString('pt-BR')
          })),
          tag: 'Comunidade'
        })));
        setWaterTests((waterResult.data || []).map(test => ({ ...test })));
        setBreedingBatches((breedingResult.data || []).map(batch => ({ ...batch })));
        setFryObservations((fryResult.data || []).map(observation => ({ ...observation })));
        setHealthRecords((healthResult.data || []).map(record => ({ ...record })));
        setEquipment((equipmentResult.data || []).map(item => ({ ...item })));
        setEquipmentMaintenance((maintenanceResult.data || []).map(item => ({ ...item })));
        setExpenses((expenseResult.data || []).map(item => ({ ...item })));
        const journalRows = photoJournalResult.data || [];
        const journalWithUrls = await Promise.all(journalRows.map(async item => {
          const { data: signed, error: signedError } = await supabase.storage.from('aquaprofish-journal').createSignedUrl(item.image_path, 86400);
          return { ...item, signedUrl: signedError ? '' : (signed?.signedUrl || '') };
        }));
        setPhotoEntries(journalWithUrls);
        setSaveError('');
      }
      if (active && showLoading) setDataLoading(false);
    }
    loadWorkspace();

    // Mantém os dados pessoais e a comunidade atualizados em outros aparelhos.
    // O RLS do Supabase limita os eventos pessoais aos registros que o usuário pode acessar.
    const realtimeTables = [
      'aquariums', 'fish', 'tasks', 'posts', 'profiles', 'post_likes',
      'post_comments', 'water_tests', 'breeding_batches', 'fry_observations',
      'health_records', 'equipment', 'expenses', 'photo_journal',
      'equipment_maintenance'
    ];
    let refreshTimer = null;
    let channel = supabase.channel('aquaprofish-workspace-' + user.id);
    realtimeTables.forEach(table => {
      channel = channel.on('postgres_changes', {
        event: '*', schema: 'public', table
      }, () => {
        if (refreshTimer) window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => {
          if (active) loadWorkspace(false);
        }, 350);
      });
    });
    channel.subscribe();

    return () => {
      active = false;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      supabase.removeChannel(channel);
    };
  }, [user?.id]);
  const [query, setQuery] = useState('');
  const [taskFilter, setTaskFilter] = useState('all');
  const [selectedSpecies, setSelectedSpecies] = useState(null);
  const [modal, setModal] = useState('');
  const [form, setForm] = useState({});
  const [mobileMenu, setMobileMenu] = useState(false);
  const [floatingMenuOpen, setFloatingMenuOpen] = useState(false);
  const floatingMenuRef = useRef(null);

  useEffect(() => {
    if (!floatingMenuOpen) return;
    const closeOnOutside = (event) => {
      if (!floatingMenuRef.current?.contains(event.target)) setFloatingMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setFloatingMenuOpen(false);
    };
    const closeOnScroll = () => setFloatingMenuOpen(false);
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('scroll', closeOnScroll, true);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('scroll', closeOnScroll, true);
    };
  }, [floatingMenuOpen]);

  useEffect(() => {
    setFloatingMenuOpen(false);
  }, [section, modal, selectedSpecies]);


  useEffect(() => {
    // Marca a entrada atual sem criar uma tela extra no histórico.
    window.history.replaceState({
      ...(window.history.state || {}),
      aquaprofish: true,
      aquaprofishDepth: 0,
      section: 'Início',
      species: null
    }, '', window.location.href);
  }, []);

  useEffect(() => {
    const handleBrowserBack = (event) => {
      const state = event.state;
      if (state?.aquaprofish) {
        setSectionState(state.section || 'Início');
        setSelectedSpecies(state.species
          ? speciesGuide.find(item => item.name === state.species) || null
          : null);
      } else {
        setSelectedSpecies(null);
        setSectionState('Início');
      }
      setModal('');
    };
    window.addEventListener('popstate', handleBrowserBack);
    return () => window.removeEventListener('popstate', handleBrowserBack);
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let disposed = false;
    let backListener;
    CapacitorApp.addListener('backButton', () => {
      if (mobileMenu) {
        setMobileMenu(false);
      } else if (modal) {
        setModal('');
      } else if (Number(window.history.state?.aquaprofishDepth || 0) > 0) {
        window.history.back();
      } else {
        // Na tela inicial, Voltar nunca fecha o app nem sai para outra atividade.
        // Normaliza o estado raiz para manter o AquaProFish como destino seguro.
        setSelectedSpecies(null);
        setSectionState('Início');
        window.history.replaceState({
          ...(window.history.state || {}),
          aquaprofish: true,
          aquaprofishDepth: 0,
          section: 'Início',
          species: null
        }, '', window.location.href);
      }
    }).then(listener => {
      if (disposed) listener.remove();
      else backListener = listener;
    }).catch(error => console.warn('AquaProFish: não foi possível registrar o botão voltar:', error));
    return () => {
      disposed = true;
      backListener?.remove();
    };
  }, [mobileMenu, modal, selectedSpecies]);

  const save = (value, setter) => setter(value);

  const totalFish = useMemo(() => fishList.reduce((sum, item) => sum + Number(item.count || 0), 0), [fishList]);

  const speciesPopulation = useMemo(() => {
    const totals = new Map();
    fishList.forEach(item => {
      const species = String(item.species || 'Espécie não informada').trim() || 'Espécie não informada';
      totals.set(species, (totals.get(species) || 0) + Number(item.count || 0));
    });
    return Array.from(totals, ([species, count]) => ({ species, count }))
      .sort((a, b) => a.species.localeCompare(b.species, 'pt-BR', { sensitivity: 'base' }));
  }, [fishList]);

  // Indicadores orientativos baseados nos registros existentes.
  const aquariumDashboard = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const recentLimit = new Date(today); recentLimit.setDate(recentLimit.getDate() - 14);
    return tanks.map(tank => {
      const latestTest = waterTests.filter(test => String(test.aquarium_id) === String(tank.id)).sort((a, b) => new Date(b.tested_at) - new Date(a.tested_at))[0] || null;
      const overdueTasks = tasks.filter(task => {
        if (task.done || String(task.aquariumId) !== String(tank.id) || !task.dueDate) return false;
        const due = new Date(String(task.dueDate).slice(0, 10) + 'T00:00:00');
        return !Number.isNaN(due.getTime()) && due < today;
      });
      const activeHealth = healthRecords.filter(record => String(record.aquarium_id) === String(tank.id) && record.status !== 'recuperado');
      const flags = [];
      if (overdueTasks.length) flags.push(overdueTasks.length + ' cuidado(s) em atraso');
      if (activeHealth.length) flags.push(activeHealth.length + ' ocorrência(s) de saúde em acompanhamento');
      if (latestTest && latestTest.ammonia !== null && Number(latestTest.ammonia) > 0) flags.push('amônia detectada no último teste');
      if (latestTest && latestTest.nitrite !== null && Number(latestTest.nitrite) > 0) flags.push('nitrito detectado no último teste');
      const testedAt = latestTest ? new Date(latestTest.tested_at) : null;
      const hasRecentTest = !!testedAt && !Number.isNaN(testedAt.getTime()) && testedAt >= recentLimit;
      if (!latestTest) flags.push('nenhuma medição de água registrada');
      else if (!hasRecentTest) flags.push('medição de água com mais de 14 dias');
      const needsAttention = overdueTasks.length > 0 || activeHealth.length > 0 || (latestTest && ((latestTest.ammonia !== null && Number(latestTest.ammonia) > 0) || (latestTest.nitrite !== null && Number(latestTest.nitrite) > 0)));
      return { tank, flags, status: needsAttention ? 'Atenção' : hasRecentTest ? 'Sem alertas' : 'Acompanhar' };
    });
  }, [tanks, waterTests, tasks, healthRecords]);
  const navItems = [
    { label: 'Início', icon: Home },
    { label: 'Aquários', icon: Waves },
    { label: 'Meus peixes', icon: Fish },
    { label: 'Rotina', icon: CalendarDays },
    { label: 'Qualidade da água', icon: Droplets },
    { label: 'Saúde dos peixes', icon: Stethoscope },
    { label: 'Guia de espécies', icon: BookOpen },
    { label: 'Equipamentos e gastos', icon: Wrench },
    { label: 'Diário de fotos', icon: Camera },
    { label: 'Reprodução e alevinos', icon: Egg },
    { label: 'Calculadoras', icon: Calculator },
    { label: 'Comunidade', icon: MessageCircle },
    { label: 'Compatibilidade e desejos', icon: HeartPulse },
    { label: 'Apoie o AquaProFish', icon: Heart },
    { label: 'Configurações', icon: Settings }
  ];

  const openModal = (type) => { setForm({}); setModal(type); };
  const filteredFish = fishList.filter(f => (f.name + ' ' + f.species + ' ' + f.tank).toLowerCase().includes(query.toLowerCase()));

  function openTankDetail(tank) {
    setSelectedTankId(tank.id);
    setSection('Detalhe do aquário');
  }

  function editTank(tank) {
    setForm({ id: tank.id, name: tank.name, volume: tank.volume === 'Não informado' ? '' : tank.volume, temperature: tank.temperature === '—' ? '' : tank.temperature, ph: tank.ph === '—' ? '' : tank.ph, status: tank.status || 'Novo' });
    setModal('editTank');
  }

  async function submitTank(e) {
    e.preventDefault();
    if (!form.name?.trim()) return;
    setSaveError('');
    const volumeNumber = Number(String(form.volume || '').replace(',', '.').match(/[0-9]+(?:\.[0-9]+)?/)?.[0] || 0);
    const values = { name: form.name.trim(), volume_liters: volumeNumber || null, volume_label: form.volume || null, temperature: form.temperature || null, ph: form.ph || null, status: form.status || 'Novo' };
    if (modal === 'editTank') {
      const { data, error } = await supabase.from('aquariums').update(values).eq('id', form.id).eq('user_id', user.id).select().single();
      if (error) { setSaveError('Não foi possível atualizar o aquário: ' + error.message); return; }
      setTanks(tanks.map(t => t.id === data.id ? { ...t, name: data.name, volume: data.volume_label || (data.volume_liters ? `${data.volume_liters} L` : 'Não informado'), temperature: data.temperature || '—', ph: data.ph || '—', status: data.status || 'Novo' } : t));
    } else {
      const { data, error } = await supabase.from('aquariums').insert({ user_id: user.id, ...values, status: 'Novo' }).select().single();
      if (error) { setSaveError('Não foi possível salvar o aquário: ' + error.message); return; }
      setTanks([...tanks, { id: data.id, name: data.name, volume: data.volume_label || (data.volume_liters ? `${data.volume_liters} L` : 'Não informado'), temperature: data.temperature || '—', ph: data.ph || '—', fish: 0, status: data.status }]);
    }
    setModal('');
  }

  function editFish(fish) {
    setForm({ id: fish.id, aquariumId: fish.aquariumId || '', name: fish.name, species: fish.species === 'Espécie não informada' ? '' : fish.species, tank: fish.tank === 'Sem aquário' ? '' : fish.tank, count: String(fish.count ?? 0) });
    setModal('editFish');
  }

  async function submitFish(e) {
    e.preventDefault();
    if (!form.name?.trim()) return;
    setSaveError('');
    const selectedTank = tanks.find(t => t.id === (form.aquariumId || form.tank));
    const quantity = Math.max(0, Math.floor(Number(form.count ?? 0)));
    if (!Number.isFinite(quantity) || quantity < 1) { setSaveError('Informe a quantidade de peixes (mínimo 1).'); return; }
    const values = { aquarium_id: selectedTank?.id || null, name: form.name.trim(), species: form.species || null, quantity };
    if (modal === 'editFish') {
      const previousFish = fishList.find(f => f.id === form.id);
      const { data, error } = await supabase.from('fish').update(values).eq('id', form.id).eq('user_id', user.id).select().single();
      if (error) { setSaveError('Não foi possível atualizar o peixe: ' + error.message); return; }
      const updatedFish = { id: data.id, aquariumId: data.aquarium_id || '', name: data.name, species: data.species || 'Espécie não informada', tank: selectedTank?.name || 'Sem aquário', count: data.quantity };
      setFishList(fishList.map(f => f.id === data.id ? updatedFish : f));
      setTanks(tanks.map(t => {
        const before = previousFish?.aquariumId === t.id ? Number(previousFish.count || 0) : 0;
        const after = selectedTank?.id === t.id ? quantity : 0;
        return before || after ? { ...t, fish: Math.max(0, t.fish - before + after) } : t;
      }));
    } else {
      const { data, error } = await supabase.from('fish').insert({ user_id: user.id, ...values }).select().single();
      if (error) { setSaveError('Não foi possível salvar o peixe: ' + error.message); return; }
      setFishList([{ id: data.id, aquariumId: data.aquarium_id || '', name: data.name, species: data.species || 'Espécie não informada', tank: selectedTank?.name || 'Sem aquário', count: data.quantity }, ...fishList]);
      if (selectedTank) setTanks(tanks.map(t => t.id === selectedTank.id ? { ...t, fish: t.fish + quantity } : t));
    }
    setModal('');
  }

  function editTask(task) {
    const date = task.dueDate ? new Date(task.dueDate) : null;
    const localDate = date && !Number.isNaN(date.getTime()) ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
    setForm({ id: task.id, title: task.title, detail: task.detail || '', dueDate: localDate, recurrence: task.recurrence || 'none', category: task.category || 'other', aquariumId: task.aquariumId || '' });
    setModal('editTask');
  }

  async function submitTask(e) {
    e.preventDefault();
    if (!form.title?.trim()) return;
    setSaveError('');
    const values = { title: form.title.trim(), detail: form.detail || null, due_date: form.dueDate ? new Date(form.dueDate).toISOString() : null, recurrence: form.recurrence || 'none', category: form.category || 'other', aquarium_id: form.aquariumId || null };
    if (modal === 'editTask') {
      const { data, error } = await supabase.from('tasks').update(values).eq('id', form.id).eq('user_id', user.id).select().single();
      if (error) { setSaveError('Não foi possível atualizar a tarefa: ' + error.message); return; }
      setTasks(current => current.map(t => t.id === data.id ? { ...t, title: data.title, detail: data.detail || '', dueDate: data.due_date || '', recurrence: data.recurrence || 'none', category: data.category || 'other', aquariumId: data.aquarium_id || '' } : t));
    } else {
      const { data, error } = await supabase.from('tasks').insert({ user_id: user.id, ...values }).select().single();
      if (error) { setSaveError('Não foi possível salvar a tarefa: ' + error.message); return; }
      setTasks(current => [{ id: data.id, title: data.title, detail: data.detail || '', dueDate: data.due_date || '', recurrence: data.recurrence || 'none', category: data.category || 'other', aquariumId: data.aquarium_id || '', done: false }, ...current]);
    }
    setModal('');
  }

  async function submitWaterTest(e) {
    e.preventDefault();
    const numericFields = ['temperature', 'ph', 'ammonia', 'nitrite', 'nitrate'];
    const values = {};
    numericFields.forEach(field => {
      const raw = String(waterForm[field] ?? '').trim().replace(',', '.');
      values[field] = raw === '' ? null : Number(raw);
    });
    if (numericFields.every(field => values[field] === null)) {
      setSaveError('Informe pelo menos um parâmetro da água.');
      return;
    }
    if (numericFields.some(field => values[field] !== null && !Number.isFinite(values[field]))) {
      setSaveError('Confira os valores informados nos parâmetros.');
      return;
    }
    setSaveError('');
    const testedAt = waterForm.testedAt ? new Date(waterForm.testedAt).toISOString() : new Date().toISOString();
    const payload = {
      user_id: user.id,
      aquarium_id: waterForm.aquariumId || null,
      tested_at: testedAt,
      ...values,
      notes: waterForm.notes.trim() || null
    };
    const { data, error } = await supabase.from('water_tests').insert(payload).select().single();
    if (error) {
      setSaveError('Não foi possível salvar a medição: ' + error.message);
      return;
    }
    setWaterTests(current => [data, ...current]);
    setWaterForm({
      aquariumId: '',
      testedAt: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
      temperature: '', ph: '', ammonia: '', nitrite: '', nitrate: '', notes: ''
    });
  }

  async function deleteWaterTest(test) {
    if (!(await confirmAction('Excluir esta medição da qualidade da água?'))) return;
    const { error } = await supabase.from('water_tests').delete().eq('id', test.id).eq('user_id', user.id);
    if (error) {
      setSaveError('Não foi possível excluir a medição: ' + error.message);
      return;
    }
    setWaterTests(current => current.filter(item => item.id !== test.id));
  }

  async function submitHealthRecord(e) {
    e.preventDefault();
    if (!form.symptoms?.trim()) { setSaveError('Descreva os sintomas ou a alteração observada.'); return; }
    setSaveError('');
    const { data, error } = await supabase.from('health_records').insert({
      user_id: user.id, aquarium_id: form.aquariumId || null,
      recorded_at: form.recordedAt ? new Date(form.recordedAt).toISOString() : new Date().toISOString(),
      fish_name: form.fishName?.trim() || null, symptoms: form.symptoms.trim(),
      treatment: form.treatment?.trim() || null, medication: form.medication?.trim() || null,
      status: form.status || 'observando', notes: form.notes?.trim() || null
    }).select().single();
    if (error) { setSaveError('Não foi possível salvar o registro de saúde: ' + error.message); return; }
    setHealthRecords(current => [data, ...current]); setModal('');
  }
  async function deleteHealthRecord(record) {
    if (!(await confirmAction('Excluir este registro de saúde?'))) return;
    const { error } = await supabase.from('health_records').delete().eq('id', record.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir o registro: ' + error.message); return; }
    setHealthRecords(current => current.filter(item => item.id !== record.id));
  }
  async function submitEquipment(e) {
    e.preventDefault();
    if (!form.name?.trim()) { setSaveError('Informe o nome do equipamento.'); return; }
    const interval = String(form.maintenanceIntervalDays ?? '').trim() === '' ? null : Number(form.maintenanceIntervalDays);
    if (interval !== null && (!Number.isInteger(interval) || interval < 1 || interval > 3650)) { setSaveError('O intervalo de manutenção deve estar entre 1 e 3650 dias.'); return; }
    setSaveError('');
    const { data, error } = await supabase.from('equipment').insert({
      user_id: user.id, aquarium_id: form.aquariumId || null, name: form.name.trim(),
      category: form.category || 'other', brand_model: form.brandModel?.trim() || null,
      installed_at: form.installedAt || null, maintenance_interval_days: interval,
      last_maintenance_at: form.lastMaintenanceAt || null, notes: form.notes?.trim() || null
    }).select().single();
    if (error) { setSaveError('Não foi possível cadastrar o equipamento: ' + error.message); return; }
    setEquipment(current => [data, ...current]); setModal('');
  }
  async function submitMaintenanceRecord(e) {
    e.preventDefault();
    if (!form.equipmentId || !form.maintainedAt) { setSaveError('Selecione o equipamento e informe a data da manutenção.'); return; }
    setSaveError('');
    const { data: log, error: logError } = await supabase.from('equipment_maintenance').insert({ user_id: user.id, equipment_id: form.equipmentId, maintained_at: form.maintainedAt, notes: form.notes?.trim() || null }).select().single();
    if (logError) { setSaveError('Não foi possível salvar o histórico da manutenção: ' + logError.message); return; }
    const { data: updated, error: updateError } = await supabase.from('equipment').update({ last_maintenance_at: form.maintainedAt }).eq('id', form.equipmentId).eq('user_id', user.id).select().single();
    setEquipmentMaintenance(current => [log, ...current].sort((a,b) => String(b.maintained_at).localeCompare(String(a.maintained_at))));
    if (updated) setEquipment(current => current.map(value => value.id === updated.id ? updated : value));
    if (updateError) setSaveError('A manutenção foi registrada no histórico, mas a próxima data prevista pode não ter sido atualizada: ' + updateError.message);
    setModal('');
  }
  async function deleteEquipment(item) {
    if (!(await confirmAction('Excluir o equipamento "' + item.name + '"? Despesas relacionadas continuarão salvas.'))) return;
    const { error } = await supabase.from('equipment').delete().eq('id', item.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir o equipamento: ' + error.message); return; }
    setEquipment(current => current.filter(value => value.id !== item.id));
    setExpenses(current => current.map(value => value.equipment_id === item.id ? { ...value, equipment_id: null } : value));
  }
  async function submitExpense(e) {
    e.preventDefault();
    const amount = Number(String(form.amount ?? '').trim().replace(',', '.'));
    if (!form.description?.trim() || !Number.isFinite(amount) || amount <= 0 || !form.spentAt) { setSaveError('Informe a descrição, a data e um valor maior que zero.'); return; }
    setSaveError('');
    const { data, error } = await supabase.from('expenses').insert({
      user_id: user.id, aquarium_id: form.aquariumId || null,
      equipment_id: form.equipmentId || null, description: form.description.trim(),
      category: form.category || 'other', amount, spent_at: form.spentAt,
      notes: form.notes?.trim() || null
    }).select().single();
    if (error) { setSaveError('Não foi possível salvar a despesa: ' + error.message); return; }
    setExpenses(current => [data, ...current]); setModal('');
  }
  async function deleteExpense(item) {
    if (!(await confirmAction('Excluir esta despesa?'))) return;
    const { error } = await supabase.from('expenses').delete().eq('id', item.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir a despesa: ' + error.message); return; }
    setExpenses(current => current.filter(value => value.id !== item.id));
  }
  async function submitPhotoEntry(e, aquariumIdOverride = null) {
    e?.preventDefault();
    const file = form.imageFile;
    if (!file) { setSaveError('Escolha uma foto para o diário.'); return; }
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) { setSaveError('Use uma imagem JPG, PNG ou WebP de até 10 MB.'); return; }
    setPhotoUploadBusy(true); setSaveError('');
    const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
    const unique = globalThis.crypto?.randomUUID?.() || (Date.now() + '-' + Math.random().toString(36).slice(2));
    const path = user.id + '/' + unique + '.' + extension;
    const { error: uploadError } = await supabase.storage.from('aquaprofish-journal').upload(path, file, { contentType: file.type, cacheControl: '3600', upsert: false });
    if (uploadError) { setSaveError('Não foi possível enviar a foto: ' + uploadError.message); setPhotoUploadBusy(false); return; }
    const { data, error } = await supabase.from('photo_journal').insert({
      user_id: user.id, aquarium_id: aquariumIdOverride || form.aquariumId || null, image_path: path,
      caption: form.caption?.trim() || null, taken_at: form.takenAt || localDateISO()
    }).select().single();
    if (error) { await supabase.storage.from('aquaprofish-journal').remove([path]); setSaveError('A foto foi enviada, mas não foi possível salvar o registro: ' + error.message); setPhotoUploadBusy(false); return; }
    const { data: signed } = await supabase.storage.from('aquaprofish-journal').createSignedUrl(path, 86400);
    setPhotoEntries(current => [{ ...data, signedUrl: signed?.signedUrl || '' }, ...current]);
    setPhotoUploadBusy(false);
    if (modal === 'photoEntry') setModal('');
    else setForm(current => ({ ...current, imageFile: null, caption: '', takenAt: localDateISO() }));
  }
  async function deletePhotoEntry(photo) {
    if (!(await confirmAction('Excluir esta foto do diário? Esta ação também remove o arquivo privado.'))) return;
    const { error } = await supabase.from('photo_journal').delete().eq('id', photo.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir o registro da foto: ' + error.message); return; }
    const { error: storageError } = await supabase.storage.from('aquaprofish-journal').remove([photo.image_path]);
    if (storageError) console.warn('O registro foi excluído, mas o arquivo poderá precisar de limpeza:', storageError);
    setPhotoEntries(current => current.filter(item => item.id !== photo.id));
    setSelectedJournalPhoto(current => current?.id === photo.id ? null : current);
  }

  async function submitBrood(e) {
    e.preventDefault();
    if (!form.species?.trim() || !form.birthDate || !Number.isInteger(Number(form.fryCount)) || Number(form.fryCount) < 0) {
      setSaveError('Informe a espécie, a data do nascimento e uma quantidade válida de alevinos.');
      return;
    }
    setSaveError('');
    const { data, error } = await supabase.from('breeding_batches').insert({
      user_id: user.id, aquarium_id: form.aquariumId || null,
      species: form.species.trim(), variety: form.variety?.trim() || null,
      birth_date: form.birthDate, fry_count: Number(form.fryCount),
      female_parent: form.femaleParent?.trim() || null,
      male_parent: form.maleParent?.trim() || null,
      notes: form.notes?.trim() || null
    }).select().single();
    if (error) { setSaveError('Não foi possível salvar a cria: ' + error.message); return; }
    setBreedingBatches(current => [data, ...current]);
    setModal('');
  }

  async function submitFryObservation(e) {
    e.preventDefault();
    const quantity = Number(form.quantity);
    const sizeRaw = String(form.averageSizeMm ?? '').trim().replace(',', '.');
    const size = sizeRaw === '' ? null : Number(sizeRaw);
    if (!form.batchId || !form.observedAt || !Number.isInteger(quantity) || quantity < 0 || (size !== null && (!Number.isFinite(size) || size < 0))) {
      setSaveError('Confira a data, a quantidade e o tamanho médio informado.');
      return;
    }
    setSaveError('');
    const { data, error } = await supabase.from('fry_observations').insert({
      user_id: user.id, batch_id: form.batchId, observed_at: form.observedAt,
      quantity, average_size_mm: size, food: form.food?.trim() || null,
      notes: form.notes?.trim() || null
    }).select().single();
    if (error) { setSaveError('Não foi possível salvar o acompanhamento: ' + error.message); return; }
    setFryObservations(current => [data, ...current]);
    setModal('');
  }

  async function deleteBreedingBatch(batch) {
    if (!(await confirmAction('Excluir este registro de cria e todo o histórico de crescimento dos alevinos?'))) return;
    const { error } = await supabase.from('breeding_batches').delete().eq('id', batch.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir o registro: ' + error.message); return; }
    setBreedingBatches(current => current.filter(item => item.id !== batch.id));
    setFryObservations(current => current.filter(item => item.batch_id !== batch.id));
  }

  async function deleteFryObservation(observation) {
    if (!(await confirmAction('Excluir este registro de crescimento?'))) return;
    const { error } = await supabase.from('fry_observations').delete().eq('id', observation.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir o acompanhamento: ' + error.message); return; }
    setFryObservations(current => current.filter(item => item.id !== observation.id));
  }

  async function submitPost(e) {
    e.preventDefault();
    const file = form.imageFile;
    if (!form.text?.trim() && !file) { setSaveError('Escreva uma mensagem ou escolha uma foto.'); return; }
    if (file && (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024)) { setSaveError('Use uma imagem JPG, PNG ou WebP de até 8 MB.'); return; }
    setSaveError('');
    let imageUrl = '', uploadedPath = '';
    if (file) {
      const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
      const unique = globalThis.crypto?.randomUUID?.() || (Date.now() + '-' + Math.random().toString(36).slice(2));
      uploadedPath = user.id + '/' + unique + '.' + extension;
      const { error: uploadError } = await supabase.storage.from('aquaprofish-community').upload(uploadedPath, file, { contentType: file.type, cacheControl: '3600', upsert: false });
      if (uploadError) { setSaveError('Não foi possível enviar a foto: ' + uploadError.message); return; }
      imageUrl = supabase.storage.from('aquaprofish-community').getPublicUrl(uploadedPath).data.publicUrl;
    }
    const { data, error } = await supabase.from('posts').insert({
      user_id: user.id, content: form.text?.trim() || 'Foto compartilhada', image_url: imageUrl || null
    }).select().single();
    if (error) { if (uploadedPath) await supabase.storage.from('aquaprofish-community').remove([uploadedPath]); setSaveError('Não foi possível publicar: ' + error.message); return; }
    setPosts(current => [{ id: data.id, userId: user.id, author: user.user_metadata?.display_name || user.user_metadata?.name || 'Você', time: 'Agora', text: data.content, imageUrl: data.image_url || '', likes: 0, likedByMe: false, comments: [], tag: 'Comunidade' }, ...current]);
    setModal('');
  }

  async function toggleLike(postId) {
    if (likeBusy[postId]) return;
    const post = posts.find(item => item.id === postId);
    if (!post) return;
    setLikeBusy(current => ({ ...current, [postId]: true }));
    setSaveError('');
    const request = post.likedByMe
      ? supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', user.id)
      : supabase.from('post_likes').insert({ post_id: postId, user_id: user.id });
    const { error } = await request;
    if (error) {
      setSaveError('Não foi possível registrar sua curtida: ' + error.message);
    } else {
      setPosts(current => current.map(item => item.id === postId ? {
        ...item, likedByMe: !item.likedByMe, likes: Math.max(0, item.likes + (item.likedByMe ? -1 : 1))
      } : item));
    }
    setLikeBusy(current => ({ ...current, [postId]: false }));
  }

  async function submitComment(postId) {
    const content = String(commentDrafts[postId] || '').trim();
    if (!content) return;
    setSaveError('');
    const { data, error } = await supabase.from('post_comments').insert({
      post_id: postId, user_id: user.id, content
    }).select().single();
    if (error) {
      setSaveError('Não foi possível publicar o comentário: ' + error.message);
      return;
    }
    const author = user.user_metadata?.display_name || user.user_metadata?.name || 'Você';
    setPosts(current => current.map(item => item.id === postId ? {
      ...item, comments: [...(item.comments || []), {
        id: data.id, userId: user.id, author, text: data.content,
        time: new Date(data.created_at).toLocaleString('pt-BR')
      }]
    } : item));
    setCommentDrafts(current => ({ ...current, [postId]: '' }));
    setExpandedComments(current => ({ ...current, [postId]: true }));
  }

  async function copyPixKey() {
    const key = '+5553991086944';
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(key);
        copied = true;
      }
    } catch { copied = false; }
    if (!copied) {
      try {
        const area = document.createElement('textarea');
        area.value = key;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.focus();
        area.select();
        area.setSelectionRange(0, area.value.length);
        copied = document.execCommand('copy');
        area.remove();
      } catch { copied = false; }
    }
    setPixCopied(copied);
    if (!copied) window.prompt('Copie a chave Pix abaixo:', key);
  }

  async function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const completed = !task.done;

    // Uma rotina recorrente reutiliza o mesmo registro: ao concluir,
    // avança o vencimento e continua pendente para a próxima ocorrência.
    // Assim, não cria uma nova linha no banco a cada conclusão.
    if (completed && task.recurrence && task.recurrence !== 'none') {
      const nextDue = nextRecurringDate(task.dueDate, task.recurrence);
      const { data, error } = await supabase
        .from('tasks')
        .update({ completed: false, due_date: nextDue })
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();
      if (error) {
        setSaveError('Não foi possível programar a próxima repetição: ' + error.message);
        return;
      }
      setTasks(current => current.map(item => item.id === id
        ? { ...item, dueDate: data.due_date || nextDue, done: false }
        : item
      ));
      return;
    }

    const { error } = await supabase.from('tasks').update({ completed }).eq('id', id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível atualizar a tarefa: ' + error.message); return; }
    setTasks(current => current.map(item => item.id === id ? { ...item, done: completed } : item));
  }
  async function deleteFish(fish) {
    if (!(await confirmAction('Excluir o peixe "' + fish.name + '"? Esta ação não pode ser desfeita.'))) return;
    setSaveError('');
    const { error } = await supabase.from('fish').delete().eq('id', fish.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir o peixe: ' + error.message); return; }
    setFishList(current => current.filter(item => item.id !== fish.id));
    if (fish.aquariumId) setTanks(current => current.map(t => t.id === fish.aquariumId ? { ...t, fish: Math.max(0, t.fish - Number(fish.count || 0)) } : t));
  }

  async function deleteTank(tank) {
    const fishCount = fishList.filter(f => f.aquariumId === tank.id).length;
    const warning = fishCount ? ' O banco também excluirá os ' + fishCount + ' cadastro(s) de peixe vinculados a este aquário.' : '';
    if (!(await confirmAction('Excluir o aquário "' + tank.name + '"?' + warning + ' Esta ação não pode ser desfeita.'))) return;
    setSaveError('');
    const { error } = await supabase.from('aquariums').delete().eq('id', tank.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir o aquário: ' + error.message); return; }
    setTanks(current => current.filter(item => item.id !== tank.id));
    setFishList(current => current.filter(item => item.aquariumId !== tank.id));
  }

  async function deleteTask(task) {
    if (!(await confirmAction('Excluir a tarefa "' + task.title + '"?'))) return;
    setSaveError('');
    const { error } = await supabase.from('tasks').delete().eq('id', task.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir a tarefa: ' + error.message); return; }
    setTasks(current => current.filter(item => item.id !== task.id));
  }

  async function deletePost(post) {
    if (!(await confirmAction('Excluir esta publicação? As curtidas e os comentários vinculados também serão removidos.'))) return;
    setSaveError('');
    const { error } = await supabase.from('posts').delete().eq('id', post.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir a publicação: ' + error.message); return; }
    setPosts(current => current.filter(item => item.id !== post.id));
    if (post.imageUrl) {
      const marker = '/aquaprofish-community/'; const markerIndex = post.imageUrl.indexOf(marker);
      if (markerIndex >= 0) { const objectPath = decodeURIComponent(post.imageUrl.slice(markerIndex + marker.length)); const { error: mediaError } = await supabase.storage.from('aquaprofish-community').remove([objectPath]); if (mediaError) console.warn('Publicação removida, mas a foto pode precisar de limpeza:', mediaError); }
    }
  }

  async function deleteComment(postId, comment) {
    if (!(await confirmAction('Excluir seu comentário?'))) return;
    setSaveError('');
    const { error } = await supabase.from('post_comments').delete().eq('id', comment.id).eq('user_id', user.id);
    if (error) { setSaveError('Não foi possível excluir o comentário: ' + error.message); return; }
    setPosts(current => current.map(item => item.id === postId ? { ...item, comments: item.comments.filter(c => c.id !== comment.id) } : item));
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function exportBackup() {
    setBackupBusy(true);
    setSettingsMessage('');
    try {
      const [aquariums, fish, taskRows, postRows, likes, comments, waterTestRows, breedingRows, fryRows, healthRows, equipmentRows, expenseRows, photoJournalRows, maintenanceRows, wishlistRows] = await Promise.all([
        supabase.from('aquariums').select('*').eq('user_id', user.id),
        supabase.from('fish').select('*').eq('user_id', user.id),
        supabase.from('tasks').select('*').eq('user_id', user.id),
        supabase.from('posts').select('*').eq('user_id', user.id),
        supabase.from('post_likes').select('*').eq('user_id', user.id),
        supabase.from('post_comments').select('*').eq('user_id', user.id),
        supabase.from('water_tests').select('*').eq('user_id', user.id),
        supabase.from('breeding_batches').select('*').eq('user_id', user.id),
        supabase.from('fry_observations').select('*').eq('user_id', user.id),
        supabase.from('health_records').select('*').eq('user_id', user.id),
        supabase.from('equipment').select('*').eq('user_id', user.id),
        supabase.from('expenses').select('*').eq('user_id', user.id),
        supabase.from('photo_journal').select('*').eq('user_id', user.id),
        supabase.from('equipment_maintenance').select('*').eq('user_id', user.id),
        supabase.from('wishlist_fish').select('*').eq('user_id', user.id)
      ]);
      const failed = [aquariums, fish, taskRows, postRows, likes, comments, waterTestRows, breedingRows, fryRows, healthRows, equipmentRows, expenseRows, photoJournalRows, maintenanceRows, wishlistRows].find(result => result.error);
      if (failed) throw failed.error;
      const backup = {
        app: 'AquaProFish',
        version: 1,
        exported_at: new Date().toISOString(),
        user_id: user.id,
        account: { email: user.email || '', display_name: displayName },
        data: {
          aquariums: aquariums.data || [],
          fish: fish.data || [],
          tasks: taskRows.data || [],
          posts: postRows.data || [],
          post_likes: likes.data || [],
          post_comments: comments.data || [],
          wishlist_fish: wishlistRows.data || [],
          water_tests: waterTestRows.data || [],
          breeding_batches: breedingRows.data || [],
          fry_observations: fryRows.data || [], health_records: healthRows.data || [], equipment: equipmentRows.data || [], expenses: expenseRows.data || [], photo_journal: photoJournalRows.data || [], equipment_maintenance: maintenanceRows.data || []
        }
      };
      const date = new Date().toISOString().slice(0, 10);
      downloadFile(JSON.stringify(backup, null, 2), 'aquaprofish-backup-' + date + '.json', 'application/json;charset=utf-8');
      setSettingsMessage('Backup criado. Guarde o arquivo em um local seguro.');
    } catch (error) {
      console.error('Erro ao exportar backup:', error);
      setSettingsMessage('Não foi possível criar o backup. Verifique a conexão e tente novamente.');
    } finally {
      setBackupBusy(false);
    }
  }

  async function exportCsv() {
    setBackupBusy(true);
    setSettingsMessage('');
    try {
      const [aquariums, fish, taskRows, postRows, waterTestRows, breedingRows, fryRows, healthRows, equipmentRows, expenseRows, photoJournalRows, maintenanceRows] = await Promise.all([
        supabase.from('aquariums').select('*').eq('user_id', user.id),
        supabase.from('fish').select('*').eq('user_id', user.id),
        supabase.from('tasks').select('*').eq('user_id', user.id),
        supabase.from('posts').select('*').eq('user_id', user.id),
        supabase.from('water_tests').select('*').eq('user_id', user.id),
        supabase.from('breeding_batches').select('*').eq('user_id', user.id),
        supabase.from('fry_observations').select('*').eq('user_id', user.id),
        supabase.from('health_records').select('*').eq('user_id', user.id),
        supabase.from('equipment').select('*').eq('user_id', user.id),
        supabase.from('expenses').select('*').eq('user_id', user.id),
        supabase.from('photo_journal').select('*').eq('user_id', user.id),
        supabase.from('equipment_maintenance').select('*').eq('user_id', user.id)
      ]);
      const failed = [aquariums, fish, taskRows, postRows, waterTestRows, breedingRows, fryRows, healthRows, equipmentRows, expenseRows, photoJournalRows, maintenanceRows].find(result => result.error);
      if (failed) throw failed.error;
      const tanksById = new Map((aquariums.data || []).map(tank => [tank.id, tank]));
      const rows = [
        ['Tipo', 'Nome', 'Detalhes', 'Aquário', 'Quantidade', 'Status', 'Prazo', 'Categoria e repetição'], 
        ...(aquariums.data || []).map(t => ['Aquário', t.name, [t.volume_label || t.volume_liters || '', t.temperature || '', t.ph || ''].filter(Boolean).join(' | '), '', '', t.status || '']),
        ...(fish.data || []).map(f => ['Peixe', f.name, f.species || '', tanksById.get(f.aquarium_id)?.name || 'Sem aquário', f.quantity ?? '', '']),
        ...(taskRows.data || []).map(t => ['Tarefa', t.title, t.detail || '', tanksById.get(t.aquarium_id)?.name || '', '', t.completed ? 'Concluída' : 'Pendente', t.due_date ? new Date(t.due_date).toLocaleString('pt-BR') : '', (taskCategories.find(c => c.value === t.category)?.label || 'Outros cuidados') + ' | ' + ({daily:'Diária',weekly:'Semanal',monthly:'Mensal'}[t.recurrence] || 'Não se repete')]),
        ...(postRows.data || []).map(p => ['Publicação', '', p.content || '', '', '', '']),
        ...(waterTestRows.data || []).map(t => ['Qualidade da água', t.aquarium_id ? (tanksById.get(t.aquarium_id)?.name || '') : 'Sem aquário', ['Temperatura: ' + (t.temperature ?? ''), 'pH: ' + (t.ph ?? ''), 'Amônia: ' + (t.ammonia ?? ''), 'Nitrito: ' + (t.nitrite ?? ''), 'Nitrato: ' + (t.nitrate ?? ''), t.notes || ''].filter(Boolean).join(' | '), '', '', '', t.tested_at ? new Date(t.tested_at).toLocaleString('pt-BR') : '']),
        ...(breedingRows.data || []).map(b => ['Cria / nascimento', b.species + (b.variety ? ' — ' + b.variety : ''), [b.female_parent ? 'Mãe: ' + b.female_parent : '', b.male_parent ? 'Pai: ' + b.male_parent : '', b.notes || ''].filter(Boolean).join(' | '), b.aquarium_id ? (tanksById.get(b.aquarium_id)?.name || '') : 'Sem aquário', b.fry_count, '', b.birth_date || '']),
        ...(fryRows.data || []).map(o => ['Crescimento de alevinos', breedingRows.data?.find(b => b.id === o.batch_id)?.species || '', [o.average_size_mm !== null ? 'Tamanho médio: ' + o.average_size_mm + ' mm' : '', o.food || '', o.notes || ''].filter(Boolean).join(' | '), '', o.quantity, '', o.observed_at || '']),
        ...(healthRows.data || []).map(h => ['Saúde dos peixes', h.fish_name || '', [h.symptoms, h.treatment || '', h.medication || '', h.status || '', h.notes || ''].filter(Boolean).join(' | '), tanksById.get(h.aquarium_id)?.name || '', '', '', h.recorded_at ? new Date(h.recorded_at).toLocaleString('pt-BR') : '']),
        ...(equipmentRows.data || []).map(item => ['Equipamento', item.name, [item.brand_model || '', item.category || '', item.notes || '', item.maintenance_interval_days ? 'Manutenção a cada ' + item.maintenance_interval_days + ' dias' : ''].filter(Boolean).join(' | '), tanksById.get(item.aquarium_id)?.name || '', '', item.last_maintenance_at || '', item.installed_at || '']),
        ...(expenseRows.data || []).map(item => ['Despesa', item.description, [item.category || '', item.notes || ''].filter(Boolean).join(' | '), tanksById.get(item.aquarium_id)?.name || '', formatCurrency(item.amount), '', item.spent_at || '']),
        ...(photoJournalRows.data || []).map(item => ['Diário de fotos', item.caption || '', 'Imagem mantida no armazenamento privado', tanksById.get(item.aquarium_id)?.name || '', '', '', item.taken_at || '']),
        ...(maintenanceRows.data || []).map(log => ['Manutenção de equipamento', equipmentRows.data?.find(item => item.id === log.equipment_id)?.name || '', log.notes || '', '', '', '', log.maintained_at || ''])
      ];
      const csv = '\uFEFF' + rows.map(row => row.map(value => '"' + String(value ?? '').replace(/"/g, '""') + '"').join(';')).join('\r\n');
      const date = new Date().toISOString().slice(0, 10);
      downloadFile(csv, 'aquaprofish-dados-' + date + '.csv', 'text/csv;charset=utf-8');
      setSettingsMessage('Planilha CSV criada com aquários, peixes, tarefas, comunidade, qualidade da água, saúde, equipamentos, despesas, crias e diário de fotos.');
    } catch (error) {
      console.error('Erro ao exportar CSV:', error);
      setSettingsMessage('Não foi possível criar a planilha. Verifique a conexão e tente novamente.');
    } finally {
      setBackupBusy(false);
    }
  }

  async function importBackup(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!(await confirmAction('Importar este backup? Os registros serão adicionados à sua conta. Os dados atuais não serão apagados e registros com o mesmo identificador serão mantidos.'))) return;
    setBackupBusy(true);
    setSettingsMessage('');
    try {
      const backup = JSON.parse(await file.text());
      if (backup?.app !== 'AquaProFish' || backup?.version !== 1 || backup?.user_id !== user.id || !backup?.data) {
        throw new Error('Este arquivo não é um backup válido desta conta AquaProFish.');
      }
      const data = backup.data;
      const pickRows = (rows, fields) => (Array.isArray(rows) ? rows : []).filter(row => row && typeof row === 'object').map(row => {
        const clean = {};
        fields.forEach(field => { if (row[field] !== undefined) clean[field] = row[field]; });
        clean.user_id = user.id;
        return clean;
      });
      const aquariums = pickRows(data.aquariums, ['id','name','volume_liters','description','created_at','volume_label','temperature','ph','status']);
      const fish = pickRows(data.fish, ['id','aquarium_id','name','species','quantity','notes','created_at']);
      const taskRows = pickRows(data.tasks, ['id','title','due_date','completed','created_at','detail','recurrence','generated_from','category','aquarium_id']);
      const waterRows = pickRows(data.water_tests, ['id','aquarium_id','tested_at','temperature','ph','ammonia','nitrite','nitrate','notes','created_at']);
      const breedingRows = pickRows(data.breeding_batches, ['id','aquarium_id','species','variety','birth_date','fry_count','female_parent','male_parent','notes','created_at']);
      const fryRows = pickRows(data.fry_observations, ['id','batch_id','observed_at','quantity','average_size_mm','food','notes','created_at']);
      const healthRows = pickRows(data.health_records, ['id','aquarium_id','recorded_at','fish_name','symptoms','treatment','medication','status','notes','created_at']);
      const equipmentRows = pickRows(data.equipment, ['id','aquarium_id','name','category','brand_model','installed_at','maintenance_interval_days','last_maintenance_at','notes','created_at']);
      const maintenanceRows = pickRows(data.equipment_maintenance, ['id','equipment_id','maintained_at','notes','created_at']);
      const expenseRows = pickRows(data.expenses, ['id','aquarium_id','equipment_id','description','category','amount','spent_at','notes','created_at']);
      const photoJournalRows = pickRows(data.photo_journal, ['id','aquarium_id','image_path','caption','taken_at','created_at']);
      const wishlistRows = pickRows(data.wishlist_fish, ['id','species','note','created_at']);
      const postRows = pickRows(data.posts, ['id','content','image_url','created_at','likes']);
      const validIds = rows => rows.filter(row => row.id && row.id !== 'undefined');
      const restore = async (table, rows, conflict = 'id') => {
        if (!rows.length) return;
        const { error } = await supabase.from(table).upsert(rows, { onConflict: conflict, ignoreDuplicates: true });
        if (error) throw error;
      };
      await restore('aquariums', validIds(aquariums));
      await restore('fish', validIds(fish));
      await restore('water_tests', validIds(waterRows));
      await restore('breeding_batches', validIds(breedingRows));
      await restore('fry_observations', validIds(fryRows));
      await restore('health_records', validIds(healthRows));
      await restore('equipment', validIds(equipmentRows));
      await restore('equipment_maintenance', validIds(maintenanceRows));
      await restore('expenses', validIds(expenseRows));
      await restore('photo_journal', validIds(photoJournalRows));
      await restore('wishlist_fish', validIds(wishlistRows));
      await restore('tasks', validIds(taskRows));
      await restore('posts', validIds(postRows));
      const postIds = [...new Set([
        ...postRows.map(row => row.id),
        ...(Array.isArray(data.post_likes) ? data.post_likes.map(row => row?.post_id) : []),
        ...(Array.isArray(data.post_comments) ? data.post_comments.map(row => row?.post_id) : [])
      ].filter(Boolean))];
      let availablePostIds = new Set(postRows.map(row => row.id).filter(Boolean));
      if (postIds.length) {
        const { data: existingPosts, error } = await supabase.from('posts').select('id').in('id', postIds);
        if (error) throw error;
        (existingPosts || []).forEach(post => availablePostIds.add(post.id));
      }
      const likes = (Array.isArray(data.post_likes) ? data.post_likes : []).filter(row => row?.post_id && availablePostIds.has(row.post_id)).map(row => ({ post_id: row.post_id, user_id: user.id, ...(row.created_at ? { created_at: row.created_at } : {}) }));
      const comments = pickRows(data.post_comments, ['id','post_id','content','created_at']).filter(row => row.id && availablePostIds.has(row.post_id));
      await restore('post_likes', likes, 'post_id,user_id');
      await restore('post_comments', comments);
      setSettingsMessage('Backup importado. Os novos registros foram adicionados; atualizando seus dados...');
      window.setTimeout(() => window.location.reload(), 1200);
    } catch (error) {
      console.error('Erro ao importar backup:', error);
      setSettingsMessage(error.message?.includes('backup válido') ? error.message : 'Não foi possível concluir a restauração. Confira se o arquivo pertence a esta conta e tente novamente.');
    } finally {
      setBackupBusy(false);
    }
  }

  const selectedTank = tanks.find(tank => String(tank.id) === String(selectedTankId));
  const selectedTankTests = waterTests.filter(test => String(test.aquarium_id) === String(selectedTankId));
  const latestTankTest = selectedTankTests[0];
  const selectedTankFish = fishList.filter(fish => String(fish.aquariumId) === String(selectedTankId));
  const selectedTankTasks = tasks.filter(task => String(task.aquariumId) === String(selectedTankId));
  const selectedTankEquipment = equipment.filter(item => String(item.aquarium_id) === String(selectedTankId));
  const selectedEquipmentIds = selectedTankEquipment.map(item => item.id);
  const selectedTankMaintenance = equipmentMaintenance.filter(log => selectedEquipmentIds.includes(log.equipment_id));
  const selectedTankHealth = healthRecords.filter(record => String(record.aquarium_id) === String(selectedTankId));
  const selectedTankPhotos = photoEntries.filter(entry => String(entry.aquarium_id) === String(selectedTankId));
  const title = section === 'Início' ? 'Seu mundo aquático em um só lugar' : section;
  const subtitle = section === 'Início' ? 'Acompanhe seus aquários, peixes e cuidados diários.' : section === 'Detalhe do aquário' && selectedTank ? 'Acompanhe a situação e o histórico deste ambiente.' : 'Organize e acompanhe seu aquarismo.';

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}aquaprofish-logo-original.png`} alt="Logomarca oficial AquaProFish" />
          <div className="brand-copy"><strong>AquaPro<span>Fish</span></strong><small>GESTÃO • CRIAÇÃO • COMUNIDADE</small></div>
          <button className="mobile-close" onClick={() => setMobileMenu(false)} aria-label="Fechar menu"><X size={20}/></button>
        </div>
        <div className="nav-caption">MENU PRINCIPAL</div>
        <nav>
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={section === label ? 'nav-item active' : 'nav-item'} onClick={() => { setSection(label); setMobileMenu(false); }}>
              <Icon size={19} /><span>{label}</span>{label === 'Comunidade' && <span className="soon-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><Sparkles size={18}/><strong>Um aquário saudável começa com bons cuidados.</strong><span>Registre, acompanhe e evolua.</span></div>
          {!Capacitor.isNativePlatform() && <>
            <PWAInstallButton variant="nav" />
          </>}
          <div className="profile"><div className="avatar">{avatarInitial}</div><div><strong>{displayName}</strong><small>Minha conta</small></div></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => { setNotificationsOpen(false); setMobileMenu(true); }} aria-label="Abrir menu"><Menu/></button>
          <div className="topbar-branding"><img className="topbar-brand-logo" src={`${import.meta.env.BASE_URL}aquaprofish-logo-original.png`} alt="Logomarca oficial AquaProFish" /><div className="topbar-brand-copy"><strong>AquaPro<span>Fish</span></strong><small>GESTÃO • CRIAÇÃO • COMUNIDADE</small></div></div>
          <div className="breadcrumb">AquaProFish <ChevronRight size={14}/> <strong>{section}</strong></div>
          <div className="top-actions"><span className="user-email">{user?.email}</span><button className="auth-logout" onClick={onSignOut}>Sair</button><span className="status-pill"><i/> Conta conectada</span><div style={{ position: 'relative' }}>
              <button type="button" className="icon-button" aria-label="Abrir central de lembretes" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(value => !value)} style={{ position: 'relative' }}>
                <Bell size={19}/>{(taskNotifications.length + historyNotifications.length) > 0 && <span style={{ position: 'absolute', top: 1, right: 1, minWidth: 16, height: 16, borderRadius: 10, background: '#e05252', color: '#fff', fontSize: 10, lineHeight: '16px', textAlign: 'center', padding: '0 3px' }}>{taskNotifications.length + historyNotifications.length}</span>}
              </button>
              {notificationsOpen && <section role="dialog" aria-label="Central de lembretes" style={{ position: 'absolute', right: 0, top: 'calc(100% + 10px)', zIndex: 1000, width: 'min(340px, calc(100vw - 32px))', maxHeight: 420, overflowY: 'auto', padding: 16, borderRadius: 14, background: 'var(--panel, #102536)', color: 'var(--text, #fff)', border: '1px solid var(--border, #294253)', boxShadow: '0 12px 36px rgba(0,0,0,.28)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}><strong>Notificações</strong><button type="button" className="icon-button" aria-label="Fechar notificações" onClick={() => setNotificationsOpen(false)}><X size={16}/></button></div>
                {historyNotifications.length > 0 && <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}><strong style={{ fontSize: 13 }}>Histórico de avisos</strong>{historyNotifications.map(item => <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'start', padding: 10, borderRadius: 10, border: '1px solid var(--border, #294253)', background: 'rgba(34,197,94,.07)' }}><div style={{ display: 'grid', gap: 5 }}><strong>{item.title}</strong><small style={{ opacity: .8 }}>{item.message}</small><small style={{ opacity: .65 }}>{item.createdAt ? new Date(item.createdAt).toLocaleString('pt-BR') : ''}</small>{item.type === 'update' && availableVersion === item.version && <a href={APK_DOWNLOAD_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--accent, #42c5d9)', fontWeight: 700 }}>Baixar atualização</a>}</div><button type="button" className="icon-button" aria-label="Remover aviso do histórico" onClick={() => dismissHistoryNotification(item.id)}><X size={15}/></button></div>)}</div>}
                {taskNotifications.length > 0 && <div style={{ display: 'grid', gap: 10 }}><strong style={{ fontSize: 13 }}>Tarefas e cuidados</strong>{taskNotifications.map(task => <button type="button" key={task.id} onClick={() => { setNotificationsOpen(false); setSection('Rotina'); }} style={{ textAlign: 'left', padding: 10, borderRadius: 10, border: '1px solid var(--border, #294253)', background: 'transparent', color: 'inherit', cursor: 'pointer' }}><strong style={{ display: 'block' }}>{task.days === null ? 'Sem prazo: ' : task.days < 0 ? 'Em atraso: ' : task.days === 0 ? 'Para hoje: ' : 'Em breve: '}{task.title}</strong><small style={{ opacity: .78 }}>{task.due && !Number.isNaN(task.due.getTime()) ? (task.due.toLocaleDateString('pt-BR') + (task.days < 0 ? ' · Atrasada' : task.days === 0 ? ' · Para hoje' : '')) : 'Sem prazo definido'} · {taskCategories.find(category => category.value === task.category)?.label || 'Outros cuidados'}</small></button>)}</div>}
                {taskNotifications.length === 0 && historyNotifications.length === 0 && <p style={{ margin: 0, opacity: .8, fontSize: 13 }}>Tudo em dia! Quando houver tarefas pendentes ou avisos de atualização, eles aparecerão aqui.</p>}
              </section>}
            </div><div className="avatar small">{avatarInitial}</div></div>
        </header>

        <div className="content">
          {saveError && <div className="note" role="alert">{saveError}</div>}
          {dataLoading && <p className="note">Carregando seus dados salvos...</p>}
          <div className="page-heading"><div><div className="eyebrow">AQUAPROFISH</div><h1>{title}</h1><p>{subtitle}</p></div>
            {section === 'Aquários' && <button className="primary-button" onClick={() => openModal('tank')}><Plus size={18}/> Novo aquário</button>}
            {section === 'Meus peixes' && <button className="primary-button" onClick={() => openModal('fish')}><Plus size={18}/> Cadastrar peixe</button>}
            {section === 'Rotina' && <button className="primary-button" onClick={() => openModal('task')}><Plus size={18}/> Nova tarefa</button>}
            {section === 'Saúde dos peixes' && <button className="primary-button" onClick={() => { setForm({ recordedAt: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0,16), status: 'observando' }); setModal('healthRecord'); }}><Plus size={18}/> Registrar ocorrência</button>}
            {section === 'Equipamentos e gastos' && <div className="heading-actions"><button className="secondary-button" onClick={() => { setForm({ spentAt: localDateISO(), category: 'other' }); setModal('expense'); }}><Plus size={17}/> Lançar gasto</button><button className="primary-button" onClick={() => { setForm({ category: 'filter', maintenanceIntervalDays: '30' }); setModal('equipment'); }}><Plus size={18}/> Cadastrar equipamento</button></div>}
            {section === 'Diário de fotos' && <button className="primary-button" onClick={() => { setForm({ takenAt: localDateISO() }); setModal('photoEntry'); }}><Plus size={18}/> Adicionar foto</button>}
            {section === 'Reprodução e alevinos' && <button className="primary-button" onClick={() => { setForm({ birthDate: new Date().toISOString().slice(0,10), fryCount: '0' }); setModal('brood'); }}><Plus size={18}/> Registrar cria</button>}
            {section === 'Comunidade' && <button className="primary-button" onClick={() => openModal('post')}><Plus size={18}/> Publicar</button>}
          </div>

          {section === 'Início' && <>
            <section className="welcome-banner"><div className="banner-copy"><span className="banner-kicker">BEM-VINDO AO AQUAPROFISH</span><h2>Mais cuidado para seus peixes.<br/><em>Mais vida para seu aquário.</em></h2><p>Tenha o controle da sua criação e acompanhe cada evolução.</p><button onClick={() => setSection('Aquários')} className="banner-button">Explorar meus aquários <ChevronRight size={17}/></button></div><div className="banner-art"><div className="bubble b1"/><div className="bubble b2"/><div className="bubble b3"/><Fish className="hero-fish f1"/><Fish className="hero-fish f2"/><Fish className="hero-fish f3"/><Waves className="hero-waves"/></div></section>
            
            <div className="section-title"><div><h2>Visão geral</h2><p>Resumo do seu ambiente aquático</p></div><span className="date-label"><CalendarDays size={15}/> Hoje</span></div>
            <div className="stats-grid">
              <Stat icon={Waves} label="Meus aquários" value={tanks.length} note="Toque para gerenciar" tone="blue" onClick={() => setSection('Aquários')}/>
              <Stat icon={Fish} label="Total de peixes" value={totalFish} note="Toque para gerenciar" tone="cyan" onClick={() => setSection('Meus peixes')}/>
              <Stat icon={Activity} label="Tarefas pendentes" value={tasks.filter(t => !t.done).length} note="Toque para abrir a rotina" tone="purple" onClick={() => setSection('Rotina')}/>
              <Stat icon={HeartPulse} label="Saúde dos aquários" value={aquariumDashboard.filter(item => item.status === 'Sem alertas').length + '/' + tanks.length} note="Com medição recente e sem alertas registrados" tone="green" onClick={() => setSection('Aquários')}/>
            </div>
            <section className="panel" style={{ marginBottom: 20 }}>
              <div className="panel-heading"><div><h3>Estado dos aquários</h3><p>Alertas calculados a partir dos seus registros</p></div><span className="count-label">{aquariumDashboard.filter(item => item.status === "Atenção").length} em atenção</span></div>
              {aquariumDashboard.length ? <div className="tank-list">
                {aquariumDashboard.map(item => <button type="button" className="tank-row" key={item.tank.id} onClick={() => openTankDetail(item.tank)} style={{ width: "100%", textAlign: "left", border: 0, cursor: "pointer", background: "transparent", color: "inherit" }}>
                  <div className="tank-icon"><Waves size={21}/></div><div className="tank-info"><strong>{item.tank.name}</strong><small>{item.flags.length ? item.flags.join(" • ") : "Medição recente e nenhum alerta registrado"}</small></div>
                  <span className={item.status === "Atenção" || item.status === "Acompanhar" ? "tag warning" : "tag success"}>{item.status}</span>
                </button>)}
              </div> : <Empty title="Nenhum aquário cadastrado" text="Cadastre seu primeiro aquário para acompanhar os indicadores."/>}
              <p className="note" style={{ marginBottom: 0 }}>Avisos orientativos: ausência de alertas não garante saúde da água ou dos peixes. Mantenha os testes e a observação em dia.</p>
            </section>

            <div className="dashboard-grid">
              <section className="panel"><div className="panel-heading"><div><h3>Meus aquários</h3><p>Resumo dos seus ambientes</p></div><button className="text-button" onClick={() => setSection('Aquários')}>Ver todos <ChevronRight size={15}/></button></div>
                <div className="tank-list">{tanks.slice(0,3).map(t => <div className="tank-row" key={t.id} role="button" tabIndex={0} onClick={() => openTankDetail(t)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') openTankDetail(t); }}><div className="tank-icon"><Waves size={21}/></div><div className="tank-info"><strong>{t.name}</strong><small>{t.volume} • {t.fish} peixes</small></div><span className={t.status === 'Atenção' ? 'tag warning' : 'tag success'}>{t.status}</span></div>)}</div>
              </section>
              <section className="panel"><div className="panel-heading"><div><h3>Cuidados de hoje</h3><p>Não deixe a rotina passar</p></div><button className="text-button" onClick={() => setSection('Rotina')}>Ver rotina <ChevronRight size={15}/></button></div>
                <div className="task-list">{tasks.slice(0,3).map(t => <label className={`task-row ${t.done ? 'task-done' : ''}`} key={t.id}><input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)}/><span className="custom-check"><Check size={13}/></span><span className="task-copy"><strong>{t.title}</strong><small>{t.detail}{t.dueDate ? " • " + new Date(t.dueDate).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : ""}{t.recurrence && t.recurrence !== 'none' ? " • " + ({daily:'Diária',weekly:'Semanal',monthly:'Mensal'}[t.recurrence]) : ''}</small></span></label>)}</div>
              </section>
            </div>
          </>}

          {section === 'Aquários' && <section className="panel page-panel"><div className="panel-heading"><div><h3>Ambientes cadastrados</h3><p>Seus aquários e parâmetros atuais</p></div><span className="count-label">{tanks.length} cadastrados</span></div>{tanks.length ? <div className="tank-cards">{tanks.map(t => <article className="tank-card" key={t.id} role="button" tabIndex={0} onClick={() => openTankDetail(t)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') openTankDetail(t); }} style={{cursor:'pointer'}}> <div className="tank-card-top"><div className="tank-icon large"><Waves size={24}/></div><span className={t.status === 'Atenção' ? 'tag warning' : 'tag success'}>{t.status}</span></div><h3>{t.name}</h3><div className="tank-volume">{t.volume}</div><div className="parameter-grid"><div><Thermometer size={16}/><span>Temperatura</span><strong>{t.temperature}</strong></div><div><Activity size={16}/><span>pH</span><strong>{t.ph}</strong></div><div><Fish size={16}/><span>Peixes</span><strong>{t.fish}</strong></div></div><div className="tank-card-actions"><button type="button" className="text-button" onClick={e => { e.stopPropagation(); editTank(t); }}><Pencil size={15}/> Editar aquário</button><button type="button" className="danger-icon-button" onClick={e => { e.stopPropagation(); deleteTank(t); }} aria-label="Excluir aquário" title="Excluir aquário"><Trash2 size={15}/></button></div></article>)}</div> : <Empty title="Nenhum aquário cadastrado" text="Adicione seu primeiro aquário para começar."/>}</section>}

          {section === 'Detalhe do aquário' && (selectedTank ? <section className="tank-detail-layout">
            <div className="tank-detail-toolbar"><button type="button" className="secondary-button" onClick={() => setSection('Aquários')}>‹ Voltar aos aquários</button><button type="button" className="text-button" onClick={() => editTank(selectedTank)}><Pencil size={15}/> Editar dados</button></div>
            <section className="panel tank-detail-hero">
              <div className="tank-card-top"><div className="tank-icon large"><Waves size={25}/></div><span className={selectedTank.status === 'Atenção' ? 'tag warning' : selectedTank.status === 'Estável' ? 'tag success' : 'tag'}>{selectedTank.status || 'Não avaliado'}</span></div>
              <h2>{selectedTank.name}</h2><p>{selectedTank.volume} · {selectedTankFish.reduce((sum, fish) => sum + Number(fish.count || 0), 0)} peixe(s) cadastrados</p>
              <div className="tank-detail-actions"><button type="button" className="primary-button" onClick={() => { setWaterForm(current => ({ ...current, aquariumId: selectedTank.id })); setSection('Qualidade da água'); }}>Registrar parâmetros</button><button type="button" className="secondary-button" onClick={() => { setForm({ aquariumId: selectedTank.id, category: 'tpa' }); setSection('Rotina'); }}>Ver rotina</button></div>
            </section>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3><Thermometer size={18}/> Parâmetros mais recentes</h3><p>{latestTankTest ? 'Medição de ' + new Date(latestTankTest.tested_at).toLocaleString('pt-BR') : 'Ainda não há medições registradas para este aquário'}</p></div><Droplets size={20}/></div>
              <div className="parameter-grid tank-detail-parameters">
                <div><Thermometer size={16}/><span>Temperatura</span><strong>{latestTankTest?.temperature ?? (selectedTank.temperature !== '—' ? selectedTank.temperature : 'Sem registro')}{latestTankTest?.temperature !== null && latestTankTest?.temperature !== undefined ? ' °C' : ''}</strong></div>
                <div><Activity size={16}/><span>pH</span><strong>{latestTankTest?.ph ?? (selectedTank.ph !== '—' ? selectedTank.ph : 'Sem registro')}</strong></div>
                <div><span>Amônia</span><strong>{latestTankTest?.ammonia ?? '—'}{latestTankTest?.ammonia !== null && latestTankTest?.ammonia !== undefined ? ' mg/L' : ''}</strong></div>
                <div><span>Nitrito</span><strong>{latestTankTest?.nitrite ?? '—'}{latestTankTest?.nitrite !== null && latestTankTest?.nitrite !== undefined ? ' mg/L' : ''}</strong></div>
                <div><span>Nitrato</span><strong>{latestTankTest?.nitrate ?? '—'}{latestTankTest?.nitrate !== null && latestTankTest?.nitrate !== undefined ? ' mg/L' : ''}</strong></div>
              </div>
              {latestTankTest?.notes && <p className="note">{latestTankTest.notes}</p>}
              <button type="button" className="text-button" onClick={() => { setWaterForm(current => ({ ...current, aquariumId: selectedTank.id })); setSection('Qualidade da água'); }}>Abrir histórico completo da água <ChevronRight size={15}/></button>
            </section>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3><Fish size={18}/> Peixes deste aquário</h3><p>{selectedTankFish.length} cadastro(s)</p></div></div>
              {selectedTankFish.length ? <div className="fish-table">{selectedTankFish.map(fish => <div className="table-row" key={fish.id}><div className="fish-name"><div className="fish-avatar"><Fish size={17}/></div><strong>{fish.name}</strong></div><span>{fish.species}</span><strong>{fish.count} un.</strong></div>)}</div> : <Empty title="Nenhum peixe vinculado" text="Cadastre peixes e associe-os a este aquário para vê-los aqui."/>}
            </section>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3><CalendarDays size={18}/> Cuidados e tarefas</h3><p>Rotinas associadas a este aquário</p></div><button type="button" className="text-button" onClick={() => setSection('Rotina')}>Abrir rotina <ChevronRight size={15}/></button></div>
              {selectedTankTasks.length ? <div className="task-list">{selectedTankTasks.slice(0,8).map(task => <div className="task-row" key={task.id}><span className="custom-check">{task.done ? <Check size={13}/> : <CalendarDays size={13}/>}</span><span className="task-copy"><strong>{task.title}</strong><small>{taskCategories.find(category => category.value === task.category)?.label || 'Outros cuidados'}{task.dueDate ? ' · ' + new Date(task.dueDate).toLocaleString('pt-BR') : ''} · {task.done ? 'Concluída' : 'Pendente'}</small>{task.detail && <small>{task.detail}</small>}</span></div>)}</div> : <Empty title="Nenhuma tarefa vinculada" text="Associe tarefas a este aquário para acompanhar TPA, alimentação e limpeza."/>}
            </section>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3><Wrench size={18}/> Limpezas e manutenção</h3><p>Registros dos equipamentos vinculados</p></div><Wrench size={20}/></div>
              {selectedTankMaintenance.length ? <div className="maintenance-history">{selectedTankMaintenance.slice(0,10).map(log => <small key={log.id}><strong>{selectedTankEquipment.find(item => item.id === log.equipment_id)?.name || 'Equipamento'}</strong> · {new Date(log.maintained_at + 'T12:00:00').toLocaleDateString('pt-BR')}{log.notes ? ' · ' + log.notes : ''}</small>)}</div> : <Empty title="Sem manutenções registradas" text="Quando registrar a limpeza ou manutenção de um equipamento deste aquário, ela aparecerá aqui."/>}
            </section>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3><Stethoscope size={18}/> Observações e saúde</h3><p>Ocorrências registradas para este aquário</p></div></div>
              {selectedTankHealth.length ? <div className="health-record-list">{selectedTankHealth.slice(0,8).map(record => <article className="health-record-card" key={record.id}><strong>{record.fish_name || 'Peixe não identificado'}</strong><small>{new Date(record.recorded_at).toLocaleString('pt-BR')} · {record.status || 'Em observação'}</small><p>{record.symptoms}</p>{record.notes && <p>{record.notes}</p>}</article>)}</div> : <Empty title="Nenhuma ocorrência registrada" text="As observações de saúde e cuidados dos peixes aparecerão nesta área."/>}
            </section>
            <section className="panel page-panel tank-journal-panel">
              <div className="panel-heading"><div><h3><Camera size={18}/> Diário do aquário</h3><p>{selectedTankPhotos.length} foto(s) registrada(s) neste aquário</p></div></div>
              <form className="tank-journal-upload" onSubmit={e => submitPhotoEntry(e, selectedTank.id)}>
                <label className="field"><span>Selecionar uma foto (JPG, PNG ou WebP; até 10 MB)</span><input key={selectedTankPhotos.length} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setForm(current => ({ ...current, aquariumId: selectedTank.id, imageFile: e.target.files?.[0] || null }))}/></label>
                <div className="form-two"><label className="field"><span>Data da foto</span><input type="date" value={form.takenAt || localDateISO()} onChange={e => setForm(current => ({ ...current, takenAt: e.target.value, aquariumId: selectedTank.id }))}/></label><label className="field"><span>Legenda (opcional)</span><input value={form.caption || ''} onChange={e => setForm(current => ({ ...current, caption: e.target.value, aquariumId: selectedTank.id }))} placeholder="Ex.: evolução dos peixes"/></label></div>
                <button type="submit" className="primary-button" disabled={photoUploadBusy || !form.imageFile}>{photoUploadBusy ? 'Enviando foto...' : 'Enviar foto para este aquário'}</button>
              </form>
              {selectedTankPhotos.length ? <div className="tank-detail-photo-grid">{selectedTankPhotos.slice(0,6).map(photo => <figure key={photo.id}><button type="button" className="tank-detail-photo-button" onClick={() => setSelectedJournalPhoto({ ...photo, caption: photo.caption || 'Registro visual' })} aria-label={`Ampliar foto: ${photo.caption || 'Foto do aquário'}`}><img className="user-uploaded-photo-preview" src={photo.signedUrl} alt={photo.caption || 'Foto do aquário'}/></button><figcaption>{photo.caption || 'Registro visual'} · {new Date(photo.taken_at + 'T12:00:00').toLocaleDateString('pt-BR')}</figcaption><button type="button" className="danger-icon-button" onClick={() => deletePhotoEntry(photo)} aria-label="Excluir foto do diário" title="Excluir foto"><Trash2 size={14}/> Excluir</button></figure>)}</div> : <Empty title="Este diário ainda está vazio" text="Escolha uma foto acima para começar o histórico visual deste aquário."/>}
              {selectedJournalPhoto && <div className="photo-lightbox" role="dialog" aria-modal="true" aria-label="Foto ampliada do aquário" onClick={() => setSelectedJournalPhoto(null)}><button type="button" className="photo-lightbox-back" onClick={() => setSelectedJournalPhoto(null)}><X size={19}/> Voltar</button><img src={selectedJournalPhoto.signedUrl} alt={selectedJournalPhoto.caption || 'Foto ampliada do aquário'} onClick={event => event.stopPropagation()}/><p>{selectedJournalPhoto.caption || 'Foto do aquário'}</p></div>}
            </section>
          </section> : <section className="panel page-panel"><Empty title="Aquário não encontrado" text="Volte à lista e selecione um aquário cadastrado."/></section>)}

          {section === 'Meus peixes' && <section className="panel page-panel"><div className="panel-heading"><div><h3>Cadastro de peixes</h3><p>Pesquise e acompanhe seus animais</p></div><div className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar peixe..."/></div></div>
            <section aria-label="Resumo da população de peixes" style={{ margin: '0 0 20px', padding: 16, borderRadius: 14, background: 'var(--surface-soft, rgba(20, 150, 170, .08))', border: '1px solid var(--border, rgba(120,160,180,.2))' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
                <div><strong style={{ display: 'block', fontSize: 16 }}>Resumo de peixes por espécie</strong><small style={{ opacity: .72 }}>Soma automática de todos os seus aquários</small></div>
                <div style={{ textAlign: 'right' }}><strong style={{ display: 'block', fontSize: 26, lineHeight: 1.1 }}>{totalFish}</strong><small style={{ opacity: .72 }}>peixes no total</small></div>
              </div>
              {speciesPopulation.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 9 }}>
                {speciesPopulation.map(item => <div key={item.species} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 10, background: 'var(--card, rgba(0,0,0,.12))' }}><span style={{ fontSize: 13, fontWeight: 600 }}>{item.species}</span><strong style={{ fontSize: 16, whiteSpace: 'nowrap' }}>{item.count}</strong></div>)}
              </div> : <p style={{ margin: 0, fontSize: 13, opacity: .75 }}>Cadastre peixes para ver a contagem por espécie.</p>}
              <small style={{ display: 'block', marginTop: 12, opacity: .65 }}>{speciesPopulation.length} espécie(s) registrada(s) · atualizado automaticamente</small>
            </section>
            <div className="fish-table"><div className="table-head"><span>PEIXE / VARIEDADE</span><span>ESPÉCIE</span><span>AQUÁRIO</span><span>QUANTIDADE</span></div>{filteredFish.map(f => <div className="table-row" key={f.id}><div className="fish-name"><div className="fish-avatar"><Fish size={19}/></div><strong>{f.name}</strong></div><span>{f.species}</span><span>{f.tank}</span><div className="fish-count-actions"><strong>{f.count}</strong><button type="button" className="text-button" onClick={() => editFish(f)}><Pencil size={14}/> Editar</button><button type="button" className="danger-icon-button" onClick={() => deleteFish(f)} aria-label="Excluir peixe" title="Excluir peixe"><Trash2 size={14}/></button></div></div>)}{!filteredFish.length && <Empty title="Nenhum peixe encontrado" text="Tente outro termo de busca ou cadastre um peixe."/>}</div></section>}

          {section === 'Rotina' && <section className="routine-dashboard">
            <div className="routine-summary-grid">
              <article className="panel routine-summary-card"><span>📅</span><div><small>Tarefas cadastradas</small><strong>{tasks.length}</strong></div></article>
              <article className="panel routine-summary-card"><span>⏰</span><div><small>Em atraso</small><strong>{tasks.filter(t => !t.done && t.dueDate && new Date(t.dueDate) < new Date()).length}</strong></div></article>
              <article className="panel routine-summary-card"><span>✅</span><div><small>Concluídas</small><strong>{tasks.filter(t => t.done).length}</strong></div></article>
            </div>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3>Agenda de cuidados</h3><p>Organize os cuidados por tipo e acompanhe os prazos</p></div><span className="count-label">{tasks.filter(t=>t.done).length} de {tasks.length} concluídas</span></div>
              <div className="progress-track"><div style={{width: (tasks.length ? tasks.filter(t=>t.done).length/tasks.length*100 : 0) + '%'}}/></div>
              <div className="routine-filters">
                {[{value:'all',label:'Todas'}, {value:'pending',label:'Pendentes'}, {value:'overdue',label:'Em atraso'}, {value:'done',label:'Concluídas'}, ...taskCategories].map(item => <button type="button" key={item.value} className={taskFilter === item.value ? 'routine-filter active' : 'routine-filter'} onClick={() => setTaskFilter(item.value)}>{item.icon ? item.icon + ' ' : ''}{item.label}</button>)}
              </div>
              <div className="routine-list">{tasks
                .filter(t => taskFilter === 'all' || (taskFilter === 'pending' && !t.done) || (taskFilter === 'done' && t.done) || (taskFilter === 'overdue' && !t.done && t.dueDate && new Date(t.dueDate) < new Date()) || t.category === taskFilter)
                .slice().sort((a,b) => {
                  if (a.done !== b.done) return a.done ? 1 : -1;
                  if (!a.dueDate) return 1;
                  if (!b.dueDate) return -1;
                  return new Date(a.dueDate) - new Date(b.dueDate);
                }).map(t => {
                  const category = taskCategories.find(c => c.value === t.category) || taskCategories[taskCategories.length - 1];
                  const overdue = !t.done && t.dueDate && new Date(t.dueDate) < new Date();
                  const dueSoon = !t.done && t.dueDate && !overdue && new Date(t.dueDate).getTime() - Date.now() <= 24 * 60 * 60 * 1000;
                  const tankName = tanks.find(tank => tank.id === t.aquariumId)?.name;
                  return <div className="routine-task-wrap" key={t.id}>
                    <label className={`task-row routine-task ${t.done ? 'task-done' : ''}`}>
                      <input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)}/>
                      <span className="custom-check"><Check size={13}/></span>
                      <span className="task-copy"><strong>{category.icon} {t.title}</strong><small>{category.label}{tankName ? ' • ' + tankName : ''}{t.detail ? ' • ' + t.detail : ''}{t.dueDate ? ' • Prazo: ' + new Date(t.dueDate).toLocaleString('pt-BR', {dateStyle:'short',timeStyle:'short'}) : ' • Sem prazo'}{t.recurrence && t.recurrence !== 'none' ? ' • Repetição: ' + ({daily:'diária',weekly:'semanal',monthly:'mensal'}[t.recurrence]) : ''}</small></span>
                      {overdue ? <span className="tag warning">Em atraso</span> : dueSoon ? <span className="tag warning">Próxima</span> : <span className={t.done ? 'tag success' : 'tag'}>{t.done ? 'Concluída' : 'Pendente'}</span>}
                      <button type="button" className="text-button task-edit-button" onClick={() => editTask(t)} aria-label="Editar tarefa" title="Editar tarefa"><Pencil size={14}/></button>
                    </label>
                    <button type="button" className="danger-icon-button" onClick={() => deleteTask(t)} aria-label="Excluir tarefa" title="Excluir tarefa"><Trash2 size={15}/></button>
                  </div>;
                })}
                {!tasks.some(t => taskFilter === 'all' || (taskFilter === 'pending' && !t.done) || (taskFilter === 'done' && t.done) || (taskFilter === 'overdue' && !t.done && t.dueDate && new Date(t.dueDate) < new Date()) || t.category === taskFilter) && <Empty title="Nenhuma tarefa nesta categoria" text="Cadastre um cuidado ou escolha outro filtro para visualizar sua agenda."/>}
              </div>
              <p className="note">Os avisos de atraso e de tarefas próximas aparecem dentro do aplicativo. As tarefas recorrentes continuam gerando o próximo prazo automaticamente.</p>
            </section>
          </section>}

          {section === 'Calculadoras' && <section className="calculators-layout">
            <div className="calculator-intro"><Calculator size={23}/><div><strong>Ferramentas de apoio ao aquarista</strong><p>Faça estimativas rápidas. Confira sempre as características do aquário e as instruções dos fabricantes.</p></div></div>
            <div className="calculator-grid">
              <article className="panel calculator-card">
                <div className="panel-heading"><div><h3>Volume do aquário</h3><p>Calcule o volume bruto e uma estimativa útil</p></div><Waves size={21}/></div>
                <div className="calculator-fields">
                  <div className="form-three"><Field label="Comprimento (cm)" type="number" step="any" value={volumeCalc.length} onChange={v=>setVolumeCalc(x=>({...x,length:v}))}/><Field label="Largura (cm)" type="number" step="any" value={volumeCalc.width} onChange={v=>setVolumeCalc(x=>({...x,width:v}))}/><Field label="Altura (cm)" type="number" step="any" value={volumeCalc.height} onChange={v=>setVolumeCalc(x=>({...x,height:v}))}/></div>
                  <Field label="Desconto de substrato e decoração (%)" type="number" value={volumeCalc.displacement} onChange={v=>setVolumeCalc(x=>({...x,displacement:v}))} placeholder="Ex.: 10"/>
                </div>
                <div className="calculator-results"><div><small>Volume bruto</small><strong>{calcVolume(volumeCalc).gross.toLocaleString('pt-BR',{maximumFractionDigits:1})} L</strong></div><div><small>Volume estimado</small><strong>{calcVolume(volumeCalc).net.toLocaleString('pt-BR',{maximumFractionDigits:1})} L</strong></div></div>
                <p className="calculator-hint">A estimativa desconta a porcentagem informada. Para dosagens, prefira o volume real de água, não apenas a medida externa do vidro.</p>
              </article>
              <article className="panel calculator-card">
                <div className="panel-heading"><div><h3>População do aquário</h3><p>Veja indicadores da população informada</p></div><Fish size={21}/></div>
                <label className="field"><span>Usar aquário cadastrado</span><select value={stockCalc.aquariumId} onChange={e=>{const id=e.target.value;const tank=tanks.find(x=>x.id===id);const vol=tank ? extractLiters(tank.volume) : '';setStockCalc(x=>({...x,aquariumId:id,volume:vol ? String(vol) : x.volume}));}}><option value="">Informar volume manualmente</option>{tanks.map(tank=><option key={tank.id} value={tank.id}>{tank.name} ({tank.volume})</option>)}</select></label>
                <div className="form-two"><Field label="Volume de água (L)" type="number" step="any" value={stockCalc.volume} onChange={v=>setStockCalc(x=>({...x,volume:v,aquariumId:''}))}/><Field label="Quantidade de peixes" type="number" value={stockCalc.count} onChange={v=>setStockCalc(x=>({...x,count:v}))}/></div>
                <Field label="Comprimento adulto médio (cm)" type="number" step="any" value={stockCalc.averageLength} onChange={v=>setStockCalc(x=>({...x,averageLength:v}))} placeholder="Ex.: 4"/>
                <div className="calculator-results"><div><small>Litros por peixe</small><strong>{calcStock(stockCalc).litersPerFish.toLocaleString('pt-BR',{maximumFractionDigits:1})} L</strong></div><div><small>Comprimento total estimado</small><strong>{calcStock(stockCalc).totalLength.toLocaleString('pt-BR',{maximumFractionDigits:1})} cm</strong></div></div>
                <p className="calculator-hint">Isto não define uma lotação segura. Espécie, formato do corpo, comportamento, filtragem, oxigenação, manutenção e tamanho adulto mudam muito a capacidade do aquário.</p>
              </article>
              <article className="panel calculator-card">
                <div className="panel-heading"><div><h3>Dosagem de produtos</h3><p>Calcule a quantidade conforme o rótulo</p></div><Droplets size={21}/></div>
                <label className="field"><span>Usar aquário cadastrado</span><select value={doseCalc.aquariumId} onChange={e=>{const id=e.target.value;const tank=tanks.find(x=>x.id===id);const vol=tank ? extractLiters(tank.volume) : '';setDoseCalc(x=>({...x,aquariumId:id,volume:vol ? String(vol) : x.volume}));}}><option value="">Informar volume manualmente</option>{tanks.map(tank=><option key={tank.id} value={tank.id}>{tank.name} ({tank.volume})</option>)}</select></label>
                <div className="form-two"><Field label="Volume de água (L)" type="number" step="any" value={doseCalc.volume} onChange={v=>setDoseCalc(x=>({...x,volume:v,aquariumId:''}))}/><Field label="Dose indicada (mL)" type="number" step="any" value={doseCalc.rate} onChange={v=>setDoseCalc(x=>({...x,rate:v}))}/></div>
                <Field label="Para quantos litros?" type="number" step="any" value={doseCalc.rateVolume} onChange={v=>setDoseCalc(x=>({...x,rateVolume:v}))}/>
                <div className="dose-result"><small>Quantidade calculada</small><strong>{calcDose(doseCalc).toLocaleString('pt-BR',{maximumFractionDigits:2})} mL</strong></div>
                <p className="calculator-hint">Use somente a dose e a proporção do rótulo do produto. Não misture produtos; confirme se a indicação é para água nova ou para o aquário inteiro.</p>
              </article>
            </div>
            <p className="note">As calculadoras fazem estimativas matemáticas e não substituem as orientações específicas para cada espécie ou produto.</p>
          </section>}

          {section === 'Qualidade da água' && <section className="water-quality-layout">
            <section className="panel ph-photo-reader">
              <div className="panel-heading"><div><h3><Camera size={19}/> Leitor de pH por foto — Labcon</h3><p>Compare seu tubo com a escala oficial antes de registrar o resultado.</p></div><Droplets size={21}/></div>
              <div className="ph-reader-instructions">
                <p><strong>Como fazer o teste:</strong> use água até a marca 1 da proveta, pingue 6 gotas com o frasco na vertical, tampe, agite e aguarde 2 minutos.</p>
                <p>Faça a leitura de preferência sob luz natural, sem flash. Depois de escolher a foto, toque no centro do líquido dentro do tubo para estimar a cor. A imagem é analisada no próprio aparelho e não é enviada nem salva.</p>
              </div>
              <label className="field ph-photo-input"><span>Fotografar o tubo ou escolher uma imagem</span><input type="file" accept="image/*" onChange={event => { const file = event.target.files?.[0]; setPhPhotoError(''); setPhPhotoResult(null); setPhPhotoPreview(file ? URL.createObjectURL(file) : ''); }}/></label>
              {phPhotoPreview && <><img className="ph-photo-preview" src={phPhotoPreview} alt="Foto do tubo do teste de pH Labcon" onClick={async event => {
                setPhPhotoError('');
                setPhPhotoResult(null);
                // Capture click coordinates before awaiting image loading; React may clear currentTarget afterward.
                const bounds = event.currentTarget.getBoundingClientRect();
                const clickX = event.clientX;
                const clickY = event.clientY;
                try {
                  const image = new Image();
                  image.src = phPhotoPreview;
                  await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
                  const x = Math.round((clickX - bounds.left) / bounds.width * image.naturalWidth);
                  const y = Math.round((clickY - bounds.top) / bounds.height * image.naturalHeight);
                  const canvas = document.createElement('canvas');
                  canvas.width = image.naturalWidth;
                  canvas.height = image.naturalHeight;
                  const context = canvas.getContext('2d', { willReadFrequently: true });
                  context.drawImage(image, 0, 0);
                  const radius = Math.max(2, Math.round(Math.min(image.naturalWidth, image.naturalHeight) * 0.008));
                  const left = Math.max(0, Math.min(image.naturalWidth - 1, x - radius));
                  const top = Math.max(0, Math.min(image.naturalHeight - 1, y - radius));
                  const width = Math.min(radius * 2 + 1, image.naturalWidth - left);
                  const height = Math.min(radius * 2 + 1, image.naturalHeight - top);
                  const pixels = context.getImageData(left, top, width, height).data;
                  const channels = [[], [], []];
                  for (let i = 0; i < pixels.length; i += 4) {
                    if (pixels[i + 3] < 200) continue;
                    channels[0].push(pixels[i]);
                    channels[1].push(pixels[i + 1]);
                    channels[2].push(pixels[i + 2]);
                  }
                  if (!channels[0].length) throw new Error('Não foi possível ler essa região da foto.');
                  // A mediana reduz o efeito de pequenos reflexos e pontos muito claros no vidro.
                  const median = values => {
                    values.sort((a,b) => a-b);
                    const middle = Math.floor(values.length / 2);
                    return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
                  };
                  const rgb = channels.map(median);
                  const toLab = ([r,g,b]) => {
                    const linear = [r,g,b].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
                    const x = (linear[0] * 0.4124 + linear[1] * 0.3576 + linear[2] * 0.1805) / 0.95047;
                    const y = (linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722);
                    const z = (linear[0] * 0.0193 + linear[1] * 0.1192 + linear[2] * 0.9505) / 1.08883;
                    const f = v => v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
                    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
                  };
                  // Referências provisórias: a amostra 7,4 foi extraída da foto real enviada pelo usuário,
                  // confirmada por comparação com a cartela Labcon e fotografada sem flash.
                  // RGB mediano medido numa região lateral do líquido, evitando o reflexo central: 19, 85, 103.
                  const swatches = [
                    { ph: 6.2, rgb: [222,210,87] }, { ph: 6.4, rgb: [196,211,94] },
                    { ph: 6.6, rgb: [148,202,119] }, { ph: 6.8, rgb: [83,181,166] },
                    { ph: 7.0, rgb: [43,161,191] }, { ph: 7.2, rgb: [26,139,205] },
                    { ph: 7.4, rgb: [19,85,103] }, { ph: 7.5, rgb: [0,101,206] }
                  ];
                  const sampleLab = toLab(rgb);
                  const ranked = swatches.map(item => ({ ...item, distance: Math.sqrt(toLab(item.rgb).reduce((sum,v,i) => sum + Math.pow(v - sampleLab[i], 2), 0)) })).sort((a,b) => a.distance - b.distance);
                  const difference = ranked[1] ? ranked[1].distance - ranked[0].distance : 0;
                  const confidence = ranked[0].distance < 18 && difference > 4 ? 'Boa' : ranked[0].distance < 30 ? 'Moderada' : 'Baixa';
                  // Sempre apresenta a referência mais próxima e preenche o campo; baixa confiança é um alerta, não bloqueio.
                  setPhPhotoResult({ ph: ranked[0].ph, rgb: rgb.map(Math.round), confidence });
                  setWaterForm(current => ({ ...current, ph: String(ranked[0].ph.toFixed(1)) }));
                } catch (error) {
                  setPhPhotoError('Não foi possível analisar esse ponto. Escolha outra foto e toque novamente no centro do líquido.');
                }
              }}/><p className="field-hint" style={{ marginTop: 10, fontWeight: 700, color: 'var(--accent, #42c5d9)', textAlign: 'center' }}>Toque na região do líquido na sua foto para calcular a estimativa do seu pH.</p></>}
              {phPhotoResult && <div className="ph-photo-result" style={{ display: 'grid', gap: 8, lineHeight: 1.5, marginTop: 14 }}><strong>Estimativa pela foto: pH {phPhotoResult.ph.toFixed(1)}</strong><span>Confiança: {phPhotoResult.confidence}</span><small>Esta estimativa não substitui a leitura do guia de cores do fabricante.</small></div>}
              {phPhotoError && <p className="note" role="status">{phPhotoError}</p>}
              <div className="ph-official-scale"><strong>Escala oficial Labcon Test pH Tropical</strong><a href="https://www.alconpet.com.br/common/img/produto/tabela-ph.webp" target="_blank" rel="noreferrer"><img src="https://www.alconpet.com.br/common/img/produto/tabela-ph.webp" alt="Tabela oficial de cores do teste Labcon pH Tropical"/></a><small>Faixa de leitura: pH 6,2 a 7,5. Toque na tabela para ampliá-la.</small></div>
              <p className="note">A estimativa usa a cor de um ponto escolhido na foto e referências aproximadas da escala. Ela pode variar com iluminação, câmera, reflexos e transparência do tubo. Sempre confira a tabela original e confirme o valor antes de salvar; não use a estimativa como única base para corrigir a água.</p>
            </section>
            <form className="panel water-test-form" onSubmit={submitWaterTest}>
              <div className="panel-heading"><div><h3>Registrar medição</h3><p>Salve os resultados dos testes do seu aquário</p></div><Droplets size={21}/></div>
              <div className="water-test-fields">
                <label className="field"><span>Aquário</span><select value={waterForm.aquariumId} onChange={e => setWaterForm(current => ({ ...current, aquariumId: e.target.value }))}><option value="">Sem aquário definido</option>{tanks.map(tank => <option key={tank.id} value={tank.id}>{tank.name}</option>)}</select></label>
                <Field label="Data e hora" type="datetime-local" value={waterForm.testedAt} onChange={value => setWaterForm(current => ({ ...current, testedAt: value }))}/>
                <Field label="Temperatura (°C)" type="number" step="any" value={waterForm.temperature} onChange={value => setWaterForm(current => ({ ...current, temperature: value }))} placeholder="Ex.: 26"/>
                <Field label="pH" type="number" step="any" value={waterForm.ph} onChange={value => setWaterForm(current => ({ ...current, ph: value }))} placeholder="Ex.: 7,0"/>
                <Field label="Amônia (mg/L)" type="number" step="any" value={waterForm.ammonia} onChange={value => setWaterForm(current => ({ ...current, ammonia: value }))} placeholder="Ex.: 0"/>
                <Field label="Nitrito (mg/L)" type="number" step="any" value={waterForm.nitrite} onChange={value => setWaterForm(current => ({ ...current, nitrite: value }))} placeholder="Ex.: 0"/>
                <Field label="Nitrato (mg/L)" type="number" step="any" value={waterForm.nitrate} onChange={value => setWaterForm(current => ({ ...current, nitrate: value }))} placeholder="Ex.: 10"/>
              </div>
              <Field label="Observações" value={waterForm.notes} onChange={value => setWaterForm(current => ({ ...current, notes: value }))} placeholder="Ex.: teste feito antes da TPA"/>
              <div className="modal-actions"><button type="submit" className="primary-button"><Plus size={17}/> Salvar medição</button></div>
              <p className="note">Registre os valores dos testes para acompanhar a evolução da água ao longo do tempo. Os resultados não substituem a avaliação adequada do aquário.</p>
            </form>
            <section className="water-trends-grid">
              <WaterTrend tests={waterTests} field="ph" label="pH" unit=""/>
              <WaterTrend tests={waterTests} field="ammonia" label="Amônia" unit=" mg/L"/>
              <WaterTrend tests={waterTests} field="nitrite" label="Nitrito" unit=" mg/L"/>
              <WaterTrend tests={waterTests} field="nitrate" label="Nitrato" unit=" mg/L"/>
              <WaterTrend tests={waterTests} field="temperature" label="Temperatura" unit=" °C"/>
            </section>
            <section className="panel water-test-history">
              <div className="panel-heading"><div><h3>Histórico de medições</h3><p>{waterTests.length} {waterTests.length === 1 ? 'registro salvo' : 'registros salvos'}</p></div><Activity size={20}/></div>
              {waterTests.length ? waterTests.map(test => <article className="water-test-row" key={test.id}>
                <div className="water-test-main"><strong>{tanks.find(tank => tank.id === test.aquarium_id)?.name || 'Sem aquário definido'}</strong><small>{new Date(test.tested_at).toLocaleString('pt-BR')}</small>
                  <div className="water-test-values">{[['Temperatura',test.temperature,'°C'],['pH',test.ph,''],['Amônia',test.ammonia,' mg/L'],['Nitrito',test.nitrite,' mg/L'],['Nitrato',test.nitrate,' mg/L']].filter(([,value]) => value !== null && value !== undefined).map(([label,value,unit]) => <span key={label}><b>{label}:</b> {value}{unit}</span>)}</div>
                  {test.notes && <p>{test.notes}</p>}
                </div>
                <button type="button" className="danger-icon-button" onClick={() => deleteWaterTest(test)} aria-label="Excluir medição" title="Excluir medição"><Trash2 size={15}/></button>
              </article>) : <Empty title="Nenhuma medição registrada" text="Registre o primeiro teste para começar seu histórico da qualidade da água."/>}
            </section>
          </section>}

          {section === 'Saúde dos peixes' && <section className="health-layout">
            <div className="health-summary-grid">
              <article className="panel routine-summary-card"><span>🩺</span><div><small>Ocorrências registradas</small><strong>{healthRecords.length}</strong></div></article>
              <article className="panel routine-summary-card"><span>💊</span><div><small>Em tratamento</small><strong>{healthRecords.filter(item => item.status === 'tratamento').length}</strong></div></article>
              <article className="panel routine-summary-card"><span>✅</span><div><small>Recuperados</small><strong>{healthRecords.filter(item => item.status === 'recuperado').length}</strong></div></article>
            </div>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3>Histórico de saúde</h3><p>Registre sintomas, cuidados e evolução de cada peixe</p></div><Stethoscope size={21}/></div>
              {healthRecords.length ? <div className="health-record-list">{healthRecords.map(record => <article className="health-record-card" key={record.id}>
                <div className="health-record-main"><div className="health-record-title"><strong>{record.fish_name || 'Peixe não identificado'}</strong><span className={'tag ' + (record.status === 'recuperado' ? 'success' : record.status === 'tratamento' ? 'warning' : '')}>{record.status === 'recuperado' ? 'Recuperado' : record.status === 'tratamento' ? 'Em tratamento' : 'Observando'}</span></div>
                  <small>{tanks.find(tank => tank.id === record.aquarium_id)?.name || 'Sem aquário definido'} • {new Date(record.recorded_at).toLocaleString('pt-BR')}</small>
                  <p><b>Sintomas:</b> {record.symptoms}</p>{record.treatment && <p><b>Cuidados:</b> {record.treatment}</p>}{record.medication && <p><b>Medicação:</b> {record.medication}</p>}{record.notes && <p>{record.notes}</p>}
                </div><button type="button" className="danger-icon-button" onClick={() => deleteHealthRecord(record)} aria-label="Excluir registro de saúde"><Trash2 size={15}/></button>
              </article>)}</div> : <Empty title="Nenhum registro de saúde" text="Anote os sintomas e os cuidados realizados para acompanhar a evolução dos peixes."/>}
              <p className="note">Este histórico ajuda a organizar observações e tratamentos. Não substitui orientação veterinária especializada em animais aquáticos.</p>
            </section>
          </section>}

          {section === 'Equipamentos e gastos' && <section className="equipment-expenses-layout">
            <div className="routine-summary-grid">
              <article className="panel routine-summary-card"><span>⚙️</span><div><small>Equipamentos</small><strong>{equipment.length}</strong></div></article>
              <article className="panel routine-summary-card"><span>🛠️</span><div><small>Manutenção vencida</small><strong>{equipment.filter(item => { const due = nextMaintenanceDate(item); return due && due < localDateISO(); }).length}</strong></div></article>
              <article className="panel routine-summary-card"><span>💰</span><div><small>Gastos neste mês</small><strong>{formatCurrency(expenses.filter(item => String(item.spent_at).slice(0,7) === localDateISO().slice(0,7)).reduce((sum,item) => sum + Number(item.amount || 0), 0))}</strong></div></article>
            </div>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3>Meus equipamentos</h3><p>Controle filtros, aquecedores, iluminação e manutenções</p></div><Wrench size={20}/></div>
              {equipment.length ? <div className="equipment-grid">{equipment.map(item => {
                const due = nextMaintenanceDate(item);
                const overdue = due && due < localDateISO();
                const categoryLabel = ({filter:'Filtro',heater:'Aquecedor',lighting:'Iluminação',pump:'Bomba',uv:'Lâmpada UV',co2:'CO₂',other:'Outro'})[item.category] || 'Outro';
                return <article className="equipment-card" key={item.id}><div className="equipment-card-head"><span className="tag">{categoryLabel}</span><button type="button" className="danger-icon-button" onClick={() => deleteEquipment(item)} aria-label="Excluir equipamento"><Trash2 size={14}/></button></div>
                  <h3>{item.name}</h3><p>{item.brand_model || 'Marca/modelo não informado'}</p><small>{tanks.find(tank => tank.id === item.aquarium_id)?.name || 'Sem aquário definido'}</small>
                  <div className="equipment-maintenance"><span>{due ? 'Próxima manutenção: ' + new Date(due + 'T12:00:00').toLocaleDateString('pt-BR') : 'Sem lembrete de manutenção'}</span>{due && <span className={'tag ' + (overdue ? 'warning' : 'success')}>{overdue ? 'Atrasada' : 'Programada'}</span>}</div>
                  {item.maintenance_interval_days ? <small>Intervalo: a cada {item.maintenance_interval_days} dias</small> : null}
                  <button type="button" className="secondary-button maintenance-button" onClick={() => { setForm({ equipmentId: item.id, maintainedAt: localDateISO(), notes: '' }); setModal('maintenanceRecord'); }}><Check size={15}/> Registrar manutenção feita</button>
                  {equipmentMaintenance.filter(log => log.equipment_id === item.id).slice(0,3).length > 0 && <div className="maintenance-history"><strong>Últimas manutenções</strong>{equipmentMaintenance.filter(log => log.equipment_id === item.id).slice(0,3).map(log => <small key={log.id}>{new Date(log.maintained_at + 'T12:00:00').toLocaleDateString('pt-BR')}{log.notes ? ' • ' + log.notes : ''}</small>)}</div>}
                  {item.notes && <p className="equipment-notes">{item.notes}</p>}
                </article>;
              })}</div> : <Empty title="Nenhum equipamento cadastrado" text="Cadastre seus equipamentos para organizar as revisões e a manutenção."/>}
            </section>
            <section className="panel page-panel">
              <div className="panel-heading"><div><h3>Despesas do aquarismo</h3><p>Compras, alimentação, medicamentos e manutenção</p></div><Wallet size={20}/></div>
              {expenses.length ? <div className="expense-list">{expenses.map(item => <article className="expense-row" key={item.id}><div><strong>{item.description}</strong><small>{({equipment:'Equipamento',food:'Alimentação',medicine:'Medicamentos',fish:'Peixes e animais',maintenance:'Manutenção',other:'Outros'})[item.category] || 'Outros'} • {item.aquarium_id ? (tanks.find(tank => tank.id === item.aquarium_id)?.name || 'Aquário') : 'Geral'} • {new Date(item.spent_at + 'T12:00:00').toLocaleDateString('pt-BR')}</small>{item.notes && <p>{item.notes}</p>}</div><strong className="expense-amount">{formatCurrency(item.amount)}</strong><button type="button" className="danger-icon-button" onClick={() => deleteExpense(item)} aria-label="Excluir despesa"><Trash2 size={14}/></button></article>)}</div> : <Empty title="Nenhuma despesa lançada" text="Registre seus gastos para acompanhar quanto investe no aquarismo."/>}
              <div className="expense-total"><span>Total registrado</span><strong>{formatCurrency(expenses.reduce((sum,item) => sum + Number(item.amount || 0), 0))}</strong></div>
            </section>
          </section>}

          {section === 'Diário de fotos' && <section className="panel page-panel photo-journal-layout">
            <div className="panel-heading"><div><h3>Evolução dos seus aquários</h3><p>Fotos privadas, visíveis somente na sua conta</p></div><Camera size={21}/></div>
            {photoEntries.length ? <div className="photo-journal-grid">{photoEntries.map(photo => <article className="photo-journal-card" key={photo.id}>
              {photo.signedUrl ? <button type="button" className="photo-journal-image-button" onClick={() => setSelectedJournalPhoto(photo)} aria-label={`Ampliar foto: ${photo.caption || 'Registro do aquário'}`}><img className="user-uploaded-photo-preview" src={photo.signedUrl} alt={photo.caption || 'Foto do diário AquaProFish'} loading="lazy"/><span className="photo-zoom-hint">Toque para ampliar</span></button> : <div className="photo-unavailable">Foto indisponível. Abra o app novamente para renovar o acesso.</div>}
              <div className="photo-journal-copy"><strong>{photo.caption || 'Registro do aquário'}</strong><small>{tanks.find(tank => tank.id === photo.aquarium_id)?.name || 'Sem aquário definido'} • {new Date(photo.taken_at + 'T12:00:00').toLocaleDateString('pt-BR')}</small><button type="button" className="danger-icon-button" onClick={() => deletePhotoEntry(photo)} aria-label="Excluir foto do diário"><Trash2 size={14}/> Excluir</button></div>
            </article>)}</div> : <Empty title="Seu diário ainda está vazio" text="Adicione fotos para comparar cores, crescimento e mudanças no aquário ao longo do tempo."/>}
            <p className="note">As imagens do diário ficam em armazenamento privado e os links de visualização expiram periodicamente; ao abrir o app, o acesso é renovado.</p>
            {selectedJournalPhoto && <div className="photo-lightbox" role="dialog" aria-modal="true" aria-label="Foto ampliada do aquário" onClick={() => setSelectedJournalPhoto(null)}><button type="button" className="photo-lightbox-back" onClick={() => setSelectedJournalPhoto(null)}><X size={19}/> Voltar</button><img src={selectedJournalPhoto.signedUrl} alt={selectedJournalPhoto.caption || 'Foto ampliada do diário AquaProFish'} onClick={event => event.stopPropagation()}/><p>{selectedJournalPhoto.caption || 'Registro do aquário'}</p></div>}
          </section>}

          {section === 'Reprodução e alevinos' && <section className="breeding-layout">
            <div className="breeding-overview">
              <article className="panel breeding-stat"><span>🐣</span><div><small>Registros de crias</small><strong>{breedingBatches.length}</strong></div></article>
              <article className="panel breeding-stat"><span>🐟</span><div><small>Total inicial de alevinos</small><strong>{breedingBatches.reduce((sum, batch) => sum + Number(batch.fry_count || 0), 0)}</strong></div></article>
              <article className="panel breeding-stat"><span>📈</span><div><small>Acompanhamentos</small><strong>{fryObservations.length}</strong></div></article>
            </div>
            <div className="section-title"><div><h2>Minhas crias</h2><p>Registre os nascimentos e acompanhe o desenvolvimento dos filhotes.</p></div></div>
            {breedingBatches.length ? <div className="breeding-list">{breedingBatches.map(batch => {
              const observations = fryObservations.filter(item => item.batch_id === batch.id).sort((a,b) => String(b.observed_at).localeCompare(String(a.observed_at)));
              const latest = observations[0];
              const currentQuantity = latest ? latest.quantity : batch.fry_count;
              return <article className="panel breeding-card" key={batch.id}>
                <div className="breeding-card-head"><div><span className="eyebrow">NASCIMENTO • {new Date(batch.birth_date + 'T12:00:00').toLocaleDateString('pt-BR')}</span><h3>{batch.species}{batch.variety ? ' — ' + batch.variety : ''}</h3><p>{tanks.find(tank => tank.id === batch.aquarium_id)?.name || 'Sem aquário definido'}</p></div><button type="button" className="danger-icon-button" onClick={() => deleteBreedingBatch(batch)} aria-label="Excluir registro de cria"><Trash2 size={15}/></button></div>
                <div className="breeding-counts"><div><small>Quantidade ao nascer</small><strong>{batch.fry_count}</strong></div><div><small>Quantidade atual</small><strong>{currentQuantity}</strong></div><div><small>Acompanhamentos</small><strong>{observations.length}</strong></div></div>
                {(batch.female_parent || batch.male_parent) && <p className="breeding-parents">{[batch.female_parent ? 'Mãe: ' + batch.female_parent : '', batch.male_parent ? 'Pai: ' + batch.male_parent : ''].filter(Boolean).join(' • ')}</p>}
                {batch.notes && <p className="breeding-notes">{batch.notes}</p>}
                <div className="breeding-history-heading"><strong>Desenvolvimento dos alevinos</strong><button type="button" className="text-button" onClick={() => { setForm({ batchId: batch.id, observedAt: new Date().toISOString().slice(0,10), quantity: String(currentQuantity), averageSizeMm: '', food: '', notes: '' }); setModal('fryObservation'); }}><Plus size={15}/> Registrar evolução</button></div>
                {observations.length ? <div className="fry-observation-list">{observations.map(item => <div className="fry-observation" key={item.id}><div><strong>{new Date(item.observed_at + 'T12:00:00').toLocaleDateString('pt-BR')}</strong><span>{item.quantity} alevinos{item.average_size_mm !== null ? ' • ' + item.average_size_mm + ' mm em média' : ''}</span>{item.food && <small>Alimentação: {item.food}</small>}{item.notes && <small>{item.notes}</small>}</div><button type="button" className="danger-icon-button" onClick={() => deleteFryObservation(item)} aria-label="Excluir acompanhamento"><Trash2 size={14}/></button></div>)}</div> : <p className="breeding-empty-history">Ainda não há registros de crescimento. Registre uma observação para acompanhar a evolução.</p>}
              </article>;
            })}</div> : <Empty title="Nenhuma cria registrada" text="Use “Registrar cria” para anotar um nascimento e começar o acompanhamento dos alevinos."/>}
            <p className="note">A quantidade atual é baseada no último acompanhamento registrado. Os registros ficam associados à sua conta e entram no backup.</p>
          </section>}

          {section === 'Comunidade' && <section className="community-layout"><div className="community-intro"><div className="community-icon"><MessageCircle size={25}/></div><div><h2>Uma comunidade que compartilha conhecimento.</h2><p>Compartilhe experiências e acompanhe os aquaristas que estão conectados agora.</p></div></div><div className="online-panel"><div className="online-heading"><div><strong>Aquaristas online agora</strong><small>Presença em tempo real na comunidade</small></div><span className="online-count">{onlineUsers.length}</span></div>{onlineUsers.length ? <div className="online-list">{onlineUsers.map(person => <div className="online-person" key={person.user_id}><span className="online-avatar">{String(person.display_name || 'A').trim().charAt(0).toUpperCase()}</span><strong>{person.display_name || 'Aquarista'}</strong><i title="Online agora"/></div>)}</div> : <p className="online-empty">Ainda não há outros aquaristas conectados. Quando alguém entrar, aparecerá aqui.</p>}</div><div className="feed">{posts.map(post => <article className="panel post-card" key={post.id}><div className="post-author"><div className="avatar">{post.author === 'Você' ? 'V' : 'A'}</div><div><strong>{post.author}</strong><small>{post.time} • {post.tag}</small></div></div>{post.userId === user.id && <button type="button" className="danger-icon-button post-delete-button" onClick={() => deletePost(post)} aria-label="Excluir publicação" title="Excluir publicação"><Trash2 size={15}/></button>}<p>{post.text}</p>{post.imageUrl && <button type="button" className="post-image-button" onClick={() => setSelectedCommunityPhoto({ url: post.imageUrl, caption: post.text || "Foto compartilhada na comunidade" })} aria-label="Ampliar foto da comunidade"><img className="post-image user-uploaded-photo-preview" src={post.imageUrl} alt="Foto compartilhada na comunidade AquaProFish" loading="lazy"/></button>}<div className="post-actions">
                  <button type="button" className={post.likedByMe ? 'post-action liked' : 'post-action'} onClick={() => toggleLike(post.id)} disabled={!!likeBusy[post.id]}>
                    <Heart size={17} fill={post.likedByMe ? 'currentColor' : 'none'}/> {post.likes} {post.likes === 1 ? 'curtida' : 'curtidas'}
                  </button>
                  <button type="button" className="post-action" onClick={() => setExpandedComments(current => ({ ...current, [post.id]: !current[post.id] }))}>
                    <MessageCircle size={17}/> {(post.comments || []).length} {(post.comments || []).length === 1 ? 'comentário' : 'comentários'}
                  </button>
                </div>
                {expandedComments[post.id] && <div className="post-comments">
                  {(post.comments || []).length ? <div className="comment-list">{post.comments.map(comment => <div className="comment-item" key={comment.id}>
                    <div className="comment-avatar">{String(comment.author || 'A').trim().charAt(0).toUpperCase()}</div>
                    <div className="comment-body"><strong>{comment.author}</strong><p>{comment.text}</p><small>{comment.time}</small></div>{comment.userId === user.id && <button type="button" className="danger-icon-button comment-delete-button" onClick={() => deleteComment(post.id, comment)} aria-label="Excluir comentário" title="Excluir comentário"><Trash2 size={13}/></button>}
                  </div>)}</div> : <p className="comments-empty">Seja o primeiro a comentar.</p>}
                  <form className="comment-form" onSubmit={event => { event.preventDefault(); submitComment(post.id); }}>
                    <input aria-label="Escreva um comentário" value={commentDrafts[post.id] || ''} onChange={event => setCommentDrafts(current => ({ ...current, [post.id]: event.target.value }))} placeholder="Escreva um comentário..." maxLength={2000}/>
                    <button type="submit" className="comment-send" disabled={!String(commentDrafts[post.id] || '').trim()}>Enviar</button>
                  </form>
                </div>}</article>)}</div><p className="note">As publicações, curtidas e comentários ficam salvos no banco de dados da comunidade.</p>{selectedCommunityPhoto && <div className="photo-lightbox" role="dialog" aria-modal="true" aria-label="Foto ampliada da comunidade" onClick={() => setSelectedCommunityPhoto(null)}><button type="button" className="photo-lightbox-back" onClick={() => setSelectedCommunityPhoto(null)}><X size={19}/> Voltar</button><img src={selectedCommunityPhoto.url} alt="Foto ampliada da comunidade AquaProFish" onClick={event => event.stopPropagation()}/><p>{selectedCommunityPhoto.caption}</p></div>}</section>}

          {section === 'Configurações' && <section className="settings-layout">
            <article className="panel settings-card">
              <div className="panel-heading"><div><h3>Minha conta</h3><p>Informações da sua conta conectada</p></div><span className="tag success">Conectada</span></div>
              <div className="settings-account"><div className="avatar">{avatarInitial}</div><div><strong>{displayName}</strong><span>{user?.email || 'E-mail não disponível'}</span><small>Conta criada em {user?.created_at ? new Date(user.created_at).toLocaleDateString('pt-BR') : '—'}</small></div></div>
              <p className="note">Seus registros ficam associados à sua conta e sincronizados com o AquaProFish.</p>
            </article>
            <article className="panel settings-card">
              <div className="panel-heading"><div><h3>Lembretes dos cuidados</h3><p>Controle os avisos de alimentação, TPA e manutenção no Android.</p></div><Bell size={20}/></div>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '12px 0', cursor: 'pointer' }}>
                <span><strong>Notificações de tarefas</strong><small style={{ display: 'block', opacity: .75, marginTop: 4 }}>Quando ativados, os avisos são programados no aparelho para tarefas com data e hora.</small></span>
                <input type="checkbox" checked={taskRemindersEnabled} onChange={event => setTaskRemindersEnabled(event.target.checked)} aria-label="Ativar lembretes de tarefas" style={{ width: 22, height: 22, accentColor: 'var(--accent, #42c5d9)', flexShrink: 0 }}/>
              </label>
              <div className="settings-divider" style={{ borderTop: '1px solid var(--border, #294253)', margin: '10px 0' }} />
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '12px 0', cursor: 'pointer' }}>
                <span><strong>Lembretes para alimentar os peixes 🐟</strong><small style={{ display: 'block', opacity: .75, marginTop: 4 }}>Todos os dias às 10:00, 16:00 e 21:00. Você pode ativar ou desativar quando quiser.</small></span>
                <input type="checkbox" checked={feedingRemindersEnabled} onChange={event => setFeedingRemindersEnabled(event.target.checked)} aria-label="Ativar lembretes de alimentação dos peixes" style={{ width: 22, height: 22, accentColor: 'var(--accent, #42c5d9)', flexShrink: 0 }}/>
              </label>
              <p className="note">Escolha separadamente os horários em que deseja receber os lembretes:</p>
              {[
                ['morning', '10:00 — Manhã'],
                ['afternoon', '16:00 — Tarde'],
                ['evening', '21:00 — Noite']
              ].map(([key, label]) => (
                <label key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '9px 0', cursor: 'pointer' }}>
                  <span><strong>{label}</strong></span>
                  <input type="checkbox" checked={feedingReminderTimes[key] !== false} disabled={!feedingRemindersEnabled} onChange={event => setFeedingReminderTimes(current => ({ ...current, [key]: event.target.checked }))} aria-label={'Ativar lembrete ' + label} style={{ width: 22, height: 22, accentColor: 'var(--accent, #42c5d9)', flexShrink: 0 }}/>
                </label>
              ))}
            </article>
            <article className="panel settings-card">
              <div className="panel-heading"><div><h3>Backup e exportação</h3><p>Tenha uma cópia dos seus registros guardada com você.</p></div><Download size={20}/></div>
              <div className="settings-actions">
                <button type="button" className="primary-button" onClick={exportBackup} disabled={backupBusy}><Download size={17}/>{backupBusy ? 'Aguarde...' : 'Exportar backup dos dados'}</button>
                <button type="button" className="secondary-button" onClick={exportCsv} disabled={backupBusy}><Download size={17}/> Exportar planilha CSV</button>
                <label className={`secondary-button settings-import ${backupBusy ? 'disabled' : ''}`}><input type="file" accept=".json,application/json" onChange={importBackup} disabled={backupBusy}/><Download size={17}/> Importar backup JSON</label>
              </div>
              <p className="note">O backup inclui os registros de aquários, peixes, tarefas, saúde, equipamentos, despesas, medições, crias, diário e comunidade. As fotos permanecem no armazenamento do AquaProFish e não são copiadas dentro do JSON. A restauração adiciona registros que faltam, sem apagar os dados atuais, e só funciona na mesma conta.</p>
              {settingsMessage && <p className="settings-message" role="status">{settingsMessage}</p>}
            </article>
            <article className="panel settings-card">
              <div className="panel-heading"><div><h3>Sobre o AquaProFish</h3><p>Gestão • Criação • Comunidade</p></div><Heart size={20}/></div>
              <div className="settings-about"><span>Desenvolvedor</span><strong>Andrino Morales Botelho</strong><span>Versão instalada</span><strong>{APP_VERSION} • 2026</strong></div>{checkingUpdate && <p className="settings-message" role="status">Verificando atualizações...</p>}{updateCheckMessage && <p className="settings-message" role="status">{updateCheckMessage}</p>}{availableVersion && <p className="settings-message" role="status">Nova versão {availableVersion} disponível! <a href={APK_DOWNLOAD_URL} target="_blank" rel="noreferrer">Baixar agora</a></p>}
              <button type="button" className="auth-logout settings-signout" onClick={onSignOut}>Sair da minha conta</button>
            </article>
          </section>}

          {section === 'Apoie o AquaProFish' && <section className="support-layout">
            <article className="support-card">
              <div className="support-heart"><Heart size={27} fill="currentColor"/></div>
              <span className="eyebrow">APOIO VOLUNTÁRIO</span>
              <h2>Ajude o AquaProFish a crescer!</h2>
              <p>O AquaProFish é gratuito. Se este aplicativo ajuda você a cuidar melhor dos seus peixes e aquários, poderá apoiar o projeto com uma contribuição voluntária de qualquer valor.</p>
              <div className="pix-key-panel">
                <span>CHAVE PIX — CELULAR</span>
                <strong>+55 53 99108-6944</strong>
              </div>
              <button type="button" className="pix-copy-button" onClick={copyPixKey}><Copy size={17}/>{pixCopied ? 'Chave Pix copiada!' : 'Copiar chave Pix'}</button>
              <p className="support-notice">A contribuição é totalmente opcional. Todas as funcionalidades permanecem gratuitas, independentemente de qualquer contribuição. Antes de confirmar, confira no aplicativo do seu banco o nome do destinatário.</p>
            </article>
            <p className="support-thanks">Obrigado por apoiar o desenvolvimento do AquaProFish! <Heart size={14} fill="currentColor"/></p>
          </section>}

          {section === 'Compatibilidade e desejos' && <CompatibilityWishlist userId={user.id} tanks={tanks} fishList={fishList}/>}

          {section === 'Guia de espécies' && <section className="panel page-panel"><div className="panel-heading"><div><h3>Conheça as espécies</h3><p>Toque em um peixe para abrir sua ficha completa</p></div><span className="tag info">{speciesGuide.length} espécies</span></div><div className="species-grid">{speciesGuide.map(species => <button type="button" className="species-card species-card-button" key={species.name} onClick={() => openSpeciesDetail(species)}><img className="species-thumb" src={species.image} alt={species.name} loading="lazy" onError={event => { event.currentTarget.style.display = 'none'; event.currentTarget.nextElementSibling.style.display = 'grid'; }}/><div className="species-illustration species-fallback"><Fish size={32}/></div><div className="species-card-copy"><h3>{species.name}</h3><i>{species.latin}</i><p>{species.summary}</p><span className="species-open">Ver ficha completa <ChevronRight size={14}/></span></div></button>)}</div></section>}
        </div>
        <section className="guia-morales-card">
              <div className="guia-morales-copy">
                <span className="guia-morales-kicker">CONTEÚDO ESPECIAL PARA AQUARISTAS</span>
                <h3>Guia Morales para criação de GUPYs</h3>
                <p>Quer aprender mais sobre criação, cuidados e reprodução de guppys? Conheça o guia ilustrado e aproveite o conteúdo por apenas <strong>R$ 3,90</strong>.</p>
                <p className="guia-morales-how">Para adquirir: acesse o site, confira a amostra grátis, faça o Pix de R$ 3,90 e envie o comprovante conforme as instruções da página. Após a confirmação, você recebe o guia completo e a senha de acesso.</p>
                <a className="guia-morales-button" href="https://guppymorales.netlify.app/" target="_blank" rel="noopener noreferrer">Conhecer e adquirir o guia <ChevronRight size={17}/></a>
              </div>
            </section>
        {!Capacitor.isNativePlatform() && <div className="footer-download-wrap"><PWAInstallButton variant="footer" /></div>}
        <footer className="footer"><span className="footer-brand">AquaProFish · Gestão • Criação • Comunidade</span>{Capacitor.isNativePlatform() && <span className="footer-version">Versão do app: <strong>{APP_VERSION}</strong></span>}<span className="footer-developer">Desenvolvedor: <strong>Andrino Morales Botelho</strong></span><span>© 2026 AquaProFish. Todos os direitos reservados.</span></footer>
      </main>

      <div className="floating-nav" ref={floatingMenuRef}>
        {floatingMenuOpen && <nav className="floating-nav-panel" aria-label="Atalhos de navegação">
          <div className="floating-nav-heading">NAVEGAÇÃO RÁPIDA</div>
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              className={section === label ? 'floating-nav-item active' : 'floating-nav-item'}
              onClick={() => { setSection(label); setMobileMenu(false); setFloatingMenuOpen(false); }}
            >
              <Icon size={17}/><span>{label}</span>
            </button>
          ))}
        </nav>}
        <button
          type="button"
          className={`floating-nav-trigger ${floatingMenuOpen ? 'is-open' : ''}`}
          aria-label={floatingMenuOpen ? 'Fechar menu flutuante' : 'Abrir menu flutuante'}
          aria-expanded={floatingMenuOpen}
          onClick={() => setFloatingMenuOpen(value => !value)}
        >
          {floatingMenuOpen ? <X size={23}/> : <Menu size={23}/>}
        </button>
      </div>

      {mobileMenu && <button className="mobile-scrim" onClick={() => setMobileMenu(false)} aria-label="Fechar menu"/>}


      {selectedSpecies && <div className="species-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedSpecies(null); }}><section className="species-detail-modal" role="dialog" aria-modal="true" aria-labelledby="species-detail-title"><button type="button" className="species-detail-close" onClick={() => setSelectedSpecies(null)} aria-label="Fechar ficha"><X size={20}/></button><img className="species-detail-image" src={selectedSpecies.image} alt={selectedSpecies.name} onError={event => { event.currentTarget.style.display = 'none'; }}/><div className="species-detail-content"><span className="eyebrow">GUIA DE ESPÉCIES • AQUAPROFISH</span><h2 id="species-detail-title">{selectedSpecies.name}</h2><i className="species-detail-latin">{selectedSpecies.latin}</i><p className="species-detail-summary">{selectedSpecies.summary}</p><p className="species-photo-credit" style={{fontSize:12,opacity:0.72,marginTop:-8}}>Foto: {selectedSpecies.photoCredit}</p><div className="species-facts-grid"><div><small>Temperatura</small><strong>{selectedSpecies.temperature}</strong></div><div><small>pH</small><strong>{selectedSpecies.ph}</strong></div><div><small>Dureza</small><strong>{selectedSpecies.hardness}</strong></div><div><small>Tamanho adulto</small><strong>{selectedSpecies.size}</strong></div></div><div className="species-detail-sections">{[['Origem',selectedSpecies.origin],['Aquário recomendado',selectedSpecies.aquarium],['Alimentação',selectedSpecies.food],['Comportamento',selectedSpecies.behavior],['Compatibilidade',selectedSpecies.compatibility],['Reprodução',selectedSpecies.reproduction],['Você sabia?',selectedSpecies.facts],['Cuidados importantes',selectedSpecies.care]].map(([heading,body]) => <article key={heading}><h3>{heading}</h3><p>{body}</p></article>)}</div><p className="species-disclaimer">Parâmetros e tamanhos são referências gerais. A necessidade real varia conforme linhagem, origem, idade, população e qualidade da água. Priorize estabilidade e pesquise a variedade específica.</p><button type="button" className="primary-button species-back-button" onClick={() => setSelectedSpecies(null)}>Voltar ao guia</button></div></section></div>}

      {confirmDialog && <div className="confirm-modal-backdrop" role="presentation"><section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message"><div className="confirm-modal-heading"><h2 id="confirm-title">Confirmar ação</h2></div><p id="confirm-message">{confirmDialog}</p><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => finishConfirmation(false)}>Cancelar</button><button type="button" className="danger-confirm-button" onClick={() => finishConfirmation(true)}>Confirmar</button></div></section></div>}

      {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(''); }}><form className="modal" onSubmit={modal === 'tank' || modal === 'editTank' ? submitTank : modal === 'fish' || modal === 'editFish' ? submitFish : modal === 'task' || modal === 'editTask' ? submitTask : modal === 'healthRecord' ? submitHealthRecord : modal === 'equipment' ? submitEquipment : modal === 'maintenanceRecord' ? submitMaintenanceRecord : modal === 'expense' ? submitExpense : modal === 'photoEntry' ? submitPhotoEntry : modal === 'brood' ? submitBrood : modal === 'fryObservation' ? submitFryObservation : submitPost}><div className="modal-heading"><div><span className="eyebrow">AQUAPROFISH</span><h2>{modal === 'tank' ? 'Adicionar aquário' : modal === 'editTank' ? 'Editar aquário' : modal === 'fish' ? 'Cadastrar peixe' : modal === 'editFish' ? 'Editar peixe' : modal === 'task' ? 'Nova tarefa' : modal === 'editTask' ? 'Editar tarefa' : modal === 'healthRecord' ? 'Registrar saúde do peixe' : modal === 'equipment' ? 'Cadastrar equipamento' : modal === 'maintenanceRecord' ? 'Registrar manutenção' : modal === 'expense' ? 'Lançar despesa' : modal === 'photoEntry' ? 'Adicionar foto ao diário' : modal === 'brood' ? 'Registrar cria' : modal === 'fryObservation' ? 'Acompanhar alevinos' : 'Nova publicação'}</h2></div><button type="button" className="icon-button" onClick={() => setModal('')}><X size={19}/></button></div>
        {(modal === 'tank' || modal === 'editTank') && <><Field label="Nome do aquário *" value={form.name || ''} onChange={v=>setForm({...form,name:v})} placeholder="Ex.: Aquário da sala"/><div className="form-two"><Field label="Volume" value={form.volume || ''} onChange={v=>setForm({...form,volume:v})} placeholder="Ex.: 100 L"/><Field label="Temperatura" value={form.temperature || ''} onChange={v=>setForm({...form,temperature:v})} placeholder="Ex.: 26 °C"/></div><Field label="pH atual" value={form.ph || ''} onChange={v=>setForm({...form,ph:v})} placeholder="Ex.: 7,0"/><label className="field"><span>Situação do aquário</span><select value={form.status || 'Novo'} onChange={e=>setForm({...form,status:e.target.value})}><option value="Novo">Ainda não avaliado</option><option value="Estável">Estável</option><option value="Atenção">Precisa de atenção</option></select></label></>}
        {(modal === 'fish' || modal === 'editFish') && <><Field label="Nome / variedade *" value={form.name || ''} onChange={v=>setForm({...form,name:v})} placeholder="Ex.: Guppy Full Red"/><Field label="Espécie" value={form.species || ''} onChange={v=>setForm({...form,species:v})} placeholder="Ex.: Poecilia reticulata"/><div className="form-two"><label className="field"><span>Aquário</span><select value={form.aquariumId || ''} onChange={e=>setForm({...form,aquariumId:e.target.value})}><option value="">Sem aquário definido</option>{tanks.map(t=><option key={t.id} value={t.id}>{t.name} ({t.volume})</option>)}</select></label><Field label="Quantidade" value={form.count ?? '0'} onChange={v=>setForm({...form,count:v})} placeholder="0" type="number"/></div></>}
        {(modal === 'task' || modal === 'editTask') && <><Field label="Nome da tarefa *" value={form.title || ''} onChange={v=>setForm({...form,title:v})} placeholder="Ex.: Alimentar os peixes"/><label className="field"><span>Tipo de cuidado</span><select value={form.category || 'other'} onChange={e=>setForm({...form,category:e.target.value})}>{taskCategories.map(category=><option key={category.value} value={category.value}>{category.icon} {category.label}</option>)}</select></label><label className="field"><span>Aquário relacionado</span><select value={form.aquariumId || ''} onChange={e=>setForm({...form,aquariumId:e.target.value})}><option value="">Todos / não definido</option>{tanks.map(tank=><option key={tank.id} value={tank.id}>{tank.name}</option>)}</select></label><Field label="Detalhes" value={form.detail || ''} onChange={v=>setForm({...form,detail:v})} placeholder="Ex.: Pela manhã, pequena quantidade"/><Field label="Data e hora do prazo (opcional)" value={form.dueDate || ''} onChange={v=>setForm({...form,dueDate:v})} type="datetime-local"/><label className="field"><span>Repetir tarefa</span><select value={form.recurrence || 'none'} onChange={e=>setForm({...form,recurrence:e.target.value})}><option value="none">Não se repete</option><option value="daily">Todos os dias</option><option value="weekly">Toda semana</option><option value="monthly">Todo mês</option></select></label><p className="field-hint">Ao concluir uma tarefa recorrente, a próxima será criada automaticamente. O aplicativo destaca tarefas atrasadas e as que vencem nas próximas 24 horas.</p></>}
        {modal === 'healthRecord' && <>
          <label className="field"><span>Aquário</span><select value={form.aquariumId || ''} onChange={e=>setForm({...form,aquariumId:e.target.value})}><option value="">Sem aquário definido</option>{tanks.map(tank=><option key={tank.id} value={tank.id}>{tank.name}</option>)}</select></label>
          <div className="form-two"><Field label="Peixe / identificação" value={form.fishName || ''} onChange={v=>setForm({...form,fishName:v})} placeholder="Ex.: Guppy fêmea azul"/><Field label="Data e hora" type="datetime-local" value={form.recordedAt || ''} onChange={v=>setForm({...form,recordedAt:v})}/></div>
          <Field label="Sintomas ou alteração observada *" value={form.symptoms || ''} onChange={v=>setForm({...form,symptoms:v})} placeholder="Ex.: apatia, nadadeiras fechadas, pontos brancos..." area/>
          <Field label="Cuidados realizados" value={form.treatment || ''} onChange={v=>setForm({...form,treatment:v})} placeholder="Ex.: isolamento, aumento de aeração..."/>
          <Field label="Medicação (se houver)" value={form.medication || ''} onChange={v=>setForm({...form,medication:v})} placeholder="Nome do produto e dose do rótulo"/>
          <label className="field"><span>Situação</span><select value={form.status || 'observando'} onChange={e=>setForm({...form,status:e.target.value})}><option value="observando">Em observação</option><option value="tratamento">Em tratamento</option><option value="recuperado">Recuperado</option></select></label>
          <Field label="Observações" value={form.notes || ''} onChange={v=>setForm({...form,notes:v})} area/>
        </>}
        {modal === 'equipment' && <>
          <Field label="Nome do equipamento *" value={form.name || ''} onChange={v=>setForm({...form,name:v})} placeholder="Ex.: Filtro externo 500 L/h"/>
          <label className="field"><span>Tipo</span><select value={form.category || 'other'} onChange={e=>setForm({...form,category:e.target.value})}><option value="filter">Filtro</option><option value="heater">Aquecedor</option><option value="lighting">Iluminação</option><option value="pump">Bomba</option><option value="uv">Lâmpada UV</option><option value="co2">CO₂</option><option value="other">Outro</option></select></label>
          <label className="field"><span>Aquário relacionado</span><select value={form.aquariumId || ''} onChange={e=>setForm({...form,aquariumId:e.target.value})}><option value="">Sem aquário definido</option>{tanks.map(tank=><option key={tank.id} value={tank.id}>{tank.name}</option>)}</select></label>
          <Field label="Marca / modelo" value={form.brandModel || ''} onChange={v=>setForm({...form,brandModel:v})} placeholder="Ex.: marca e modelo"/>
          <div className="form-two"><Field label="Data de instalação" type="date" value={form.installedAt || ''} onChange={v=>setForm({...form,installedAt:v})}/><Field label="Intervalo de manutenção (dias)" type="number" value={form.maintenanceIntervalDays || ''} onChange={v=>setForm({...form,maintenanceIntervalDays:v})} placeholder="Ex.: 30"/></div>
          <Field label="Última manutenção" type="date" value={form.lastMaintenanceAt || ''} onChange={v=>setForm({...form,lastMaintenanceAt:v})}/>
          <Field label="Observações" value={form.notes || ''} onChange={v=>setForm({...form,notes:v})} area/>
        </>}
        {modal === 'maintenanceRecord' && <>
          <label className="field"><span>Equipamento</span><select value={form.equipmentId || ''} onChange={e=>setForm({...form,equipmentId:e.target.value})}>{equipment.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <Field label="Data da manutenção *" type="date" value={form.maintainedAt || localDateISO()} onChange={v=>setForm({...form,maintainedAt:v})}/>
          <Field label="Serviço realizado / observações" value={form.notes || ''} onChange={v=>setForm({...form,notes:v})} placeholder="Ex.: limpeza do rotor, troca de perlon..." area/>
        </>}
        {modal === 'expense' && <>
          <Field label="Descrição *" value={form.description || ''} onChange={v=>setForm({...form,description:v})} placeholder="Ex.: Ração para os guppys"/>
          <div className="form-two"><Field label="Valor em reais *" type="number" step="0.01" value={form.amount || ''} onChange={v=>setForm({...form,amount:v})} placeholder="Ex.: 25,90"/><Field label="Data *" type="date" value={form.spentAt || localDateISO()} onChange={v=>setForm({...form,spentAt:v})}/></div>
          <label className="field"><span>Categoria</span><select value={form.category || 'other'} onChange={e=>setForm({...form,category:e.target.value})}><option value="equipment">Equipamentos</option><option value="food">Alimentação</option><option value="medicine">Medicamentos</option><option value="fish">Peixes e animais</option><option value="maintenance">Manutenção</option><option value="other">Outros</option></select></label>
          <label className="field"><span>Aquário</span><select value={form.aquariumId || ''} onChange={e=>setForm({...form,aquariumId:e.target.value})}><option value="">Despesa geral</option>{tanks.map(tank=><option key={tank.id} value={tank.id}>{tank.name}</option>)}</select></label>
          <label className="field"><span>Equipamento relacionado (opcional)</span><select value={form.equipmentId || ''} onChange={e=>setForm({...form,equipmentId:e.target.value})}><option value="">Não se aplica</option>{equipment.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <Field label="Observações" value={form.notes || ''} onChange={v=>setForm({...form,notes:v})} area/>
        </>}
        {modal === 'photoEntry' && <>
          <label className="field"><span>Foto * (JPG, PNG ou WebP; máximo 10 MB)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setForm({...form,imageFile:e.target.files?.[0] || null})}/></label>
          <label className="field"><span>Aquário</span><select value={form.aquariumId || ''} onChange={e=>setForm({...form,aquariumId:e.target.value})}><option value="">Sem aquário definido</option>{tanks.map(tank=><option key={tank.id} value={tank.id}>{tank.name}</option>)}</select></label>
          <div className="form-two"><Field label="Data da foto" type="date" value={form.takenAt || localDateISO()} onChange={v=>setForm({...form,takenAt:v})}/><Field label="Legenda" value={form.caption || ''} onChange={v=>setForm({...form,caption:v})} placeholder="Ex.: crescimento após 30 dias"/></div>
          <p className="field-hint">A imagem ficará privada, vinculada à sua conta AquaProFish.</p>
        </>}
        {modal === 'brood' && <>
          <Field label="Espécie *" value={form.species || ''} onChange={v=>setForm({...form,species:v})} placeholder="Ex.: Guppy, Plati, Molinésia..."/>
          <Field label="Variedade (opcional)" value={form.variety || ''} onChange={v=>setForm({...form,variety:v})} placeholder="Ex.: Full Red, Wagtail..."/>
          <label className="field"><span>Aquário</span><select value={form.aquariumId || ''} onChange={e=>setForm({...form,aquariumId:e.target.value})}><option value="">Sem aquário definido</option>{tanks.map(tank=><option key={tank.id} value={tank.id}>{tank.name}</option>)}</select></label>
          <div className="form-two"><Field label="Data do nascimento *" type="date" value={form.birthDate || new Date().toISOString().slice(0,10)} onChange={v=>setForm({...form,birthDate:v})}/><Field label="Quantidade de alevinos *" type="number" value={form.fryCount ?? '0'} onChange={v=>setForm({...form,fryCount:v})} placeholder="Ex.: 15"/></div>
          <div className="form-two"><Field label="Mãe / fêmea (opcional)" value={form.femaleParent || ''} onChange={v=>setForm({...form,femaleParent:v})} placeholder="Identificação da fêmea"/><Field label="Pai / macho (opcional)" value={form.maleParent || ''} onChange={v=>setForm({...form,maleParent:v})} placeholder="Identificação do macho"/></div>
          <Field label="Observações" value={form.notes || ''} onChange={v=>setForm({...form,notes:v})} placeholder="Ex.: primeira cria, cor dos pais..." area/>
        </>}
        {modal === 'fryObservation' && <>
          <label className="field"><span>Registro de cria</span><select value={form.batchId || ''} onChange={e=>setForm({...form,batchId:e.target.value})}>{breedingBatches.map(batch=><option key={batch.id} value={batch.id}>{batch.species}{batch.variety ? ' — ' + batch.variety : ''} • {new Date(batch.birth_date + 'T12:00:00').toLocaleDateString('pt-BR')}</option>)}</select></label>
          <div className="form-two"><Field label="Data do acompanhamento *" type="date" value={form.observedAt || new Date().toISOString().slice(0,10)} onChange={v=>setForm({...form,observedAt:v})}/><Field label="Quantidade viva *" type="number" value={form.quantity ?? ''} onChange={v=>setForm({...form,quantity:v})} placeholder="Ex.: 14"/></div>
          <Field label="Tamanho médio (mm)" type="number" step="any" value={form.averageSizeMm || ''} onChange={v=>setForm({...form,averageSizeMm:v})} placeholder="Ex.: 8"/>
          <Field label="Alimentação" value={form.food || ''} onChange={v=>setForm({...form,food:v})} placeholder="Ex.: náuplios de artêmia, microvermes..."/>
          <Field label="Observações" value={form.notes || ''} onChange={v=>setForm({...form,notes:v})} placeholder="Ex.: estão nadando bem, separados por tamanho..." area/>
        </>}
        {modal === 'post' && <><Field label="O que você gostaria de compartilhar?" value={form.text || ''} onChange={v=>setForm({...form,text:v})} placeholder="Conte uma experiência ou faça uma pergunta..." area/><label className="field"><span>Foto opcional (JPG, PNG ou WebP até 8 MB)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setForm({...form,imageFile:e.target.files?.[0] || null})}/></label><p className="field-hint">Fotos anexadas a uma publicação ficam visíveis publicamente na comunidade.</p></>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setModal('')}>Cancelar</button><button type="submit" className="primary-button" disabled={photoUploadBusy}>{photoUploadBusy ? 'Enviando foto...' : <><Plus size={17}/> Salvar</>}</button></div>
      </form></div>}
    </div>
  );
}

function Stat({ icon: Icon, label, value, note, tone, onClick }) {
  return <article className="stat-card" role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick} onKeyDown={e => { if (onClick && (e.key === 'Enter' || e.key === ' ')) onClick(); }} style={onClick ? {cursor:'pointer'} : undefined}><div className={'stat-icon '+tone}><Icon size={20}/></div><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}
function calcVolume(values) {
  const l=Number(values.length), w=Number(values.width), h=Number(values.height), d=Number(values.displacement);
  const valid=[l,w,h,d].every(Number.isFinite) && l>0 && w>0 && h>0 && d>=0 && d<=90;
  if(!valid) return {gross:0,net:0};
  const gross=l*w*h/1000;
  return {gross,net:gross*(1-d/100)};
}
function extractLiters(value) {
  const match=String(value ?? '').replace(',','.').match(/[0-9]+(?:\.[0-9]+)?/);
  return match ? Number(match[0]) : 0;
}
function calcStock(values) {
  const volume=Number(values.volume), count=Number(values.count), length=Number(values.averageLength);
  const valid=volume>0 && count>=0 && length>=0 && [volume,count,length].every(Number.isFinite);
  return {litersPerFish:valid && count>0 ? volume/count : 0,totalLength:valid ? count*length : 0};
}
function calcDose(values) {
  const volume=Number(values.volume), rate=Number(values.rate), rateVolume=Number(values.rateVolume);
  return volume>0 && rate>=0 && rateVolume>0 && [volume,rate,rateVolume].every(Number.isFinite) ? volume*rate/rateVolume : 0;
}

function localDateISO() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0,10);
}
function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
}
function nextMaintenanceDate(item) {
  const base = item.last_maintenance_at || item.installed_at;
  const interval = Number(item.maintenance_interval_days || 0);
  if (!base || !interval) return null;
  const date = new Date(String(base).slice(0,10) + 'T12:00:00');
  if (Number.isNaN(date.getTime())) return null;
  date.setDate(date.getDate() + interval);
  return date.toISOString().slice(0,10);
}
function Field({ label, value, onChange, placeholder, type='text', area=false, step }) {
  return <label className="field"><span>{label}</span>{area ? <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows="4"/> : <input type={type} step={step} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>}</label>;
}
function Empty({ title, text }) { return <div className="empty-state"><Fish size={28}/><strong>{title}</strong><span>{text}</span></div>; }
function WaterTrend({ tests, field, label, unit }) {
  const values = tests.filter(test => test[field] !== null && test[field] !== undefined).slice(0, 8).reverse();
  const numbers = values.map(test => Number(test[field]));
  const min = numbers.length ? Math.min(...numbers) : 0;
  const max = numbers.length ? Math.max(...numbers) : 1;
  const range = max - min || 1;
  const points = numbers.map((value, index) => {
    const x = numbers.length === 1 ? 150 : 12 + (index / (numbers.length - 1)) * 276;
    const y = 78 - ((value - min) / range) * 58;
    return { x, y };
  });
  return <article className="panel water-trend-card"><div className="water-trend-heading"><strong>{label}</strong><span>{numbers.length ? numbers[numbers.length - 1] + unit : 'Sem dados'}</span></div>{numbers.length ? <><svg viewBox="0 0 300 92" role="img" aria-label={'Evolução de ' + label}><polyline points={points.map(point => point.x + ',' + point.y).join(' ')} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>{points.map((point,index) => <circle key={index} cx={point.x} cy={point.y} r="3.5" fill="currentColor"/>)}</svg><small>{values.length === 1 ? 'Uma medição registrada' : values.length + ' medições mais recentes'}</small></> : <p>Registre medições para visualizar a evolução.</p>}</article>;
}

function App() {
  const [session, setSession] = useState(null);

  // Registra a versão no perfil da conta quando o app Android é aberto.
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !session?.user?.id) return;
    supabase.from('profiles').upsert({
      id: session.user.id,
      app_version: APP_VERSION,
      app_version_updated_at: new Date().toISOString()
    }, { onConflict: 'id' }).then(({ error }) => {
      if (error) console.warn('AquaProFish: não foi possível atualizar a versão do perfil:', error);
    });
  }, [session?.user?.id]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    CapacitorUpdater.notifyAppReady().catch(error => {
      console.warn('AquaProFish: Capgo não conseguiu confirmar a inicialização:', error);
    });
  }, []);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    // Mantém o conteúdo abaixo da barra de status do Android.
    StatusBar.setOverlaysWebView({ overlay: false }).catch(error => {
      console.warn('AquaProFish: não foi possível ajustar a área segura:', error);
    });
    StatusBar.setBackgroundColor({ color: '#071522' }).catch(() => {});
    StatusBar.setStyle({ style: StatusBarStyle.Light }).catch(() => {});
  }, []);
  const oneSignalInitPromise = useRef(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (loading || !Capacitor.isNativePlatform()) return;
    let active = true;

    async function configurePushNotifications() {
      try {
        if (!oneSignalInitPromise.current) {
          oneSignalInitPromise.current = OneSignal.initialize('1a72fe1c-2b6c-405a-b018-c0e9b1b9acba');
        }
        await oneSignalInitPromise.current;
        if (!active) return;

        // A versão identifica a instalação mesmo quando o aquarista está desconectado.
        // Sem essa etiqueta, instalações antigas podem ficar fora dos avisos de atualização.
        await OneSignal.User.addTag('app_version', APP_VERSION);
        if (!active) return;

        if (session?.user?.id) {
          await OneSignal.login(session.user.id);
        } else {
          await OneSignal.logout();
        }
        if (!active) return;

        // A inscrição push é por dispositivo e não depende de login no AquaProFish.
        let hasPermission = await OneSignal.Notifications.hasPermission();
        if (!hasPermission) {
          hasPermission = await OneSignal.Notifications.requestPermission(true);
        }
        if (hasPermission) {
          await OneSignal.User.pushSubscription.optIn();
        }
      } catch (error) {
        console.warn('AquaProFish: não foi possível configurar notificações push:', error);
      }
    }

    configurePushNotifications();
    return () => { active = false; };
  }, [loading, session?.user?.id]);

  if (loading) return <main className="auth-screen"><p className="auth-loading">Carregando AquaProFish...</p></main>;
  if (!session) return <Auth />;
  return <Dashboard user={session.user} onSignOut={() => supabase.auth.signOut()} />;
}
export default App;
