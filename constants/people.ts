export interface Person {
  id: string;
  name: string;
  profilePath: string;
  knownFor: string;
  popularity: number;
}

export const popularPeople: Person[] = [
  {
    id: '1',
    name: 'Cillian Murphy',
    profilePath: 'https://image.tmdb.org/t/p/w500/i899VAV39YpS29YpS8S3S8Y.jpg',
    knownFor: 'Oppenheimer, Peaky Blinders',
    popularity: 98.5,
  },
  {
    id: '2',
    name: 'Zendaya',
    profilePath: 'https://image.tmdb.org/t/p/w500/r2JlvzZt1iB0rZqLd3g68bU6G5H.jpg',
    knownFor: 'Dune, Spider-Man, Euphoria',
    popularity: 97.2,
  },
  {
    id: '3',
    name: 'Robert Downey Jr.',
    profilePath: 'https://image.tmdb.org/t/p/w500/im9SAqUE6YVFEptUyZ4oEzmSTlb.jpg',
    knownFor: 'Iron Man, Avengers, Oppenheimer',
    popularity: 96.8,
  },
  {
    id: '4',
    name: 'Margot Robbie',
    profilePath: 'https://image.tmdb.org/t/p/w500/euDPyqLnuwaU6YywmOpD9Pz9okn.jpg',
    knownFor: 'Barbie, Suicide Squad, Wolf of Wall Street',
    popularity: 95.4,
  },
  {
    id: '5',
    name: 'Timothée Chalamet',
    profilePath: 'https://image.tmdb.org/t/p/w500/BEv9pGv86Vc0756Y7mSfs9p4N.jpg',
    knownFor: 'Dune, Wonka, Call Me by Your Name',
    popularity: 94.9,
  },
  {
    id: '6',
    name: 'Florence Pugh',
    profilePath: 'https://image.tmdb.org/t/p/w500/fhE9uS48Zpzbub4Y8Asv9YpX6vF.jpg',
    knownFor: 'Black Widow, Oppenheimer, Dune: Part Two',
    popularity: 93.7,
  },
  {
    id: '7',
    name: 'Austin Butler',
    profilePath: 'https://image.tmdb.org/t/p/w500/iM57Lh3N27NAnm690XjJp6T0okn.jpg',
    knownFor: 'Elvis, Dune: Part Two, Masters of the Air',
    popularity: 92.1,
  },
  {
    id: '8',
    name: 'Emily Blunt',
    profilePath: 'https://image.tmdb.org/t/p/w500/798Y9S3S8YpS29YpS8S3S8Y.jpg',
    knownFor: 'Oppenheimer, A Quiet Place, Sicario',
    popularity: 91.5,
  },
  {
    id: '9',
    name: 'Ryan Gosling',
    profilePath: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    knownFor: 'Barbie, La La Land, Blade Runner 2049',
    popularity: 90.8,
  },
  {
    id: '10',
    name: 'Scarlett Johansson',
    profilePath: 'https://image.tmdb.org/t/p/w500/6vS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'Black Widow, Avengers, Lucy',
    popularity: 89.9,
  },
  {
    id: '11',
    name: 'Tom Hardy',
    profilePath: 'https://image.tmdb.org/t/p/w500/yVgfNb9778HqP7S8S3S8YpS29Y.jpg',
    knownFor: 'Venom, Inception, Mad Max: Fury Road',
    popularity: 88.5,
  },
  {
    id: '12',
    name: 'Ana de Armas',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'Knives Out, No Time to Die, Blonde',
    popularity: 87.2,
  },
  {
    id: '13',
    name: 'Pedro Pascal',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'The Last of Us, The Mandalorian, Game of Thrones',
    popularity: 86.9,
  },
  {
    id: '14',
    name: 'Jenna Ortega',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'Wednesday, Scream, X',
    popularity: 85.5,
  },
  {
    id: '15',
    name: 'Keanu Reeves',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'John Wick, The Matrix, Speed',
    popularity: 84.9,
  },
  {
    id: '16',
    name: 'Millie Bobby Brown',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'Stranger Things, Enola Holmes, Godzilla',
    popularity: 83.7,
  },
  {
    id: '17',
    name: 'Henry Cavill',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'Man of Steel, The Witcher, Mission: Impossible',
    popularity: 82.5,
  },
  {
    id: '18',
    name: 'Elizabeth Olsen',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'WandaVision, Avengers, Wind River',
    popularity: 81.9,
  },
  {
    id: '19',
    name: 'Chris Pratt',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: 'Guardians of the Galaxy, Jurassic World',
    popularity: 80.8,
  },
  {
    id: '20',
    name: 'Anya Taylor-Joy',
    profilePath: 'https://image.tmdb.org/t/p/w500/vkoS8YpS29YpS8S3S8YpS29Y.jpg',
    knownFor: "The Queen's Gambit, Furiosa, The Menu",
    popularity: 79.5,
  },
];
