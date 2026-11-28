export type GameId =
  | 'battleship'
  | 'durak'
  | 'spy'
  | 'dots'
  | 'checkers'
  | 'uno'
  | 'chess'
  | 'snakesladders'
  | 'airhockey'
  | 'blockblast'
  | 'bowling3d'
  | 'snake';

export interface GameMeta {
  id: GameId;
  title: string;
  subtitle: string;
  bg: string;
  shadow: string;
  players: string;
}

export const GAMES: GameMeta[] = [
  {
    id: 'chess',
    title: 'ШАХМАТЫ',
    subtitle: 'Против бота или вдвоём',
    bg: '#4A6572',
    shadow: '#2B3E47',
    players: '1-2',
  },
  {
    id: 'battleship',
    title: 'МОРСКОЙ БОЙ',
    subtitle: 'Бой с ботом или 2 игрока',
    bg: '#2998F2',
    shadow: '#1767AD',
    players: '1-2',
  },
  {
    id: 'uno',
    title: 'УНО',
    subtitle: 'Карточная битва цветов',
    bg: '#E63956',
    shadow: '#A11A31',
    players: '1-4',
  },
  {
    id: 'checkers',
    title: 'ШАШКИ',
    subtitle: 'Классика с дамками',
    bg: '#F28E26',
    shadow: '#B5600E',
    players: '1-2',
  },
  {
    id: 'blockblast',
    title: 'БЛОК БЛАСТ',
    subtitle: 'Собери линии из фигур',
    bg: '#F06595',
    shadow: '#B3325F',
    players: '1',
  },
  {
    id: 'snakesladders',
    title: 'ЗМЕИ И ЛЕСТНИЦЫ',
    subtitle: 'Доберись до клетки 100',
    bg: '#16B8A6',
    shadow: '#0D7D70',
    players: '1-2',
  },
  {
    id: 'airhockey',
    title: 'АЭРОХОККЕЙ',
    subtitle: 'Бей шайбу в ворота',
    bg: '#3B5BDB',
    shadow: '#233A9E',
    players: '1-2',
  },
  {
    id: 'durak',
    title: 'ДУРАК',
    subtitle: 'Подкидной 36 карт',
    bg: '#EB4B4B',
    shadow: '#AE2424',
    players: '1-2',
  },
  {
    id: 'dots',
    title: 'ТОЧКИ',
    subtitle: '5 в ряд / Гомоку',
    bg: '#28BD66',
    shadow: '#188445',
    players: '1-2',
  },
  {
    id: 'spy',
    title: 'ШПИОН',
    subtitle: 'Найди шпиона в компании',
    bg: '#9152E0',
    shadow: '#5E27A6',
    players: '3-8',
  },
  {
    id: 'bowling3d',
    title: '3D БОУЛИНГ',
    subtitle: 'Встряхни или свайпни шар',
    bg: '#0EA5E9',
    shadow: '#0369A1',
    players: '1',
  },
  {
    id: 'snake',
    title: 'ЗМЕЙКА',
    subtitle: 'Неоновая классика',
    bg: '#66A80F',
    shadow: '#437305',
    players: '1',
  },
];
