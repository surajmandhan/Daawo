export interface Movie {
  id: string;
  title: string;
  poster: string;
  backdrop: string;
  year: number;
  rating: number;
  duration: string;
  genre: string[];
  synopsis: string;
  cast: CastMember[];
  maturityRating: string;
  match: number;
  isNew?: boolean;
  isTrending?: boolean;
  trendingRank?: number;
  progress?: number; // 0-1 for continue watching
}

export interface CastMember {
  name: string;
  character: string;
  avatar: string;
}

export interface Category {
  id: string;
  name: string;
  movies: Movie[];
}

export interface Credit {
  year: number | string;
  title: string;
  character: string;
  mediaType?: 'movie' | 'tv';
  department?: string;
  movieId?: string;
}

export interface CastProfile {
  id: string;
  name: string;
  avatar: string;
  biography: string;
  knownForDepartment: string;
  knownCredits: number;
  gender: string;
  birthdate: string;
  placeOfBirth: string;
  alsoKnownAs: string[];
  knownFor: Movie[]; // Reference to movies they are known for
  actingCredits: Credit[]; // Timeline credits
  socialLinks?: {
    instagram?: string;
    twitter?: string;
    facebook?: string;
    imdb?: string;
  };
}
