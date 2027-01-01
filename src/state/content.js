// LexAscend — state/content.js
import { ARTICLES } from "../data/culture.js";
import { DICTATIONS } from "../data/dictations.js";
import { EXERCISES, REDLINES } from "../data/exercises.js";
import { FLASHCARDS } from "../data/flashcards.js";
import { MOOCS } from "../data/moocs.js";
import { appState } from "./store.js";

export const essayGlossXP = new Set();

export const getMoocs = () => [...MOOCS, ...appState.customMoocs];

export const getArticles = () => [...ARTICLES, ...appState.customArticles];

export const getExercises = () => [...EXERCISES, ...appState.customExercises];

export const getRedlines = () => [...REDLINES, ...appState.customRedlines];

export const getFlashcards = () => [...FLASHCARDS, ...appState.customFlashcards, ...(appState.profile.knowledge?.cards||[])];

export const getDictations = () => [...DICTATIONS, ...appState.customDictations];
