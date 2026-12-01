import type { RoomId } from './world';

/**
 * Every object you can use in the house and the feature it will open.
 *
 * Nothing here links anywhere yet: using an object opens an in-game panel only.
 * When a feature is ready, give it a `status: 'live'` and a panel of its own.
 */
export interface Item {
  id: string;
  room: RoomId;
  /** The object in the room ("TV"). */
  object: string;
  /** The feature it opens ("Movie and show reviews"). */
  feature: string;
  description: string;
  status: 'soon' | 'live';
}

const soon = (id: string, room: RoomId, object: string, feature: string, description: string): Item => ({
  id,
  room,
  object,
  feature,
  description,
  status: 'soon',
});

export const ITEMS: Item[] = [
  // The Lounge
  soon('tv', 'lounge', 'TV', 'Movie and show reviews', 'Rate and review the movies and series you have watched.'),
  soon('game-console', 'lounge', 'Gaming console', 'Game reviews', 'Scores and notes for every game you have played.'),
  soon('coffee-table', 'lounge', 'Coffee table', 'Customizable dashboard', 'Pin the things you check most into one glanceable view.'),
  {
    id: 'wall-frame',
    room: 'lounge',
    object: 'Wall frame',
    feature: 'Motivational quotes',
    description: 'A fresh line of encouragement every time you look.',
    status: 'live',
  },
  soon('bulletin-board', 'lounge', 'Bulletin board', 'Weekly quests', 'A new set of small challenges pinned up every week.'),

  // The Office
  soon('computer', 'office', 'Computer', 'Timedoor attendance generator', 'Generate Timedoor attendance records in a few clicks.'),
  soon('calendar', 'office', 'Wall calendar', 'Schedule', 'See what is coming up this week and this month.'),
  soon('planner', 'office', 'Planner', 'Work day planner', 'Shape your work day, block by block.'),
  soon('sticky-notes', 'office', 'Sticky notes', 'Reminders', 'Quick reminders so nothing slips through.'),
  soon('whiteboard', 'office', 'Whiteboard', 'Tasks and priorities', 'Sort your tasks by what matters most.'),

  // The Memory Library
  soon('bookshelf', 'library', 'Bookshelf', 'Book reviews', 'Your reading list, ratings and notes.'),
  soon('photo-album', 'library', 'Photo album', 'Memorables', 'Moments worth keeping, gathered in one album.'),
  soon('writing-desk', 'library', 'Writing desk', 'Journal and daily logs', 'Write down the day, big or small.'),
  soon('mailbox', 'library', 'Mailbox', 'FutureMe letters', 'Write letters that open on a date in the future.'),
  soon('archive-cabinet', 'library', 'Archive cabinet', 'Personal wrapped statistics', 'Your year in numbers, wrapped up.'),

  // The Treasury
  soon('cash-register', 'treasury', 'Cash register', 'Log transactions', 'Record money in and money out.'),
  soon('safe', 'treasury', 'Safe', 'Savings and balances', 'Every account and balance in one place.'),
  soon('ledger', 'treasury', 'Ledger', 'Budgets and financial history', 'Set budgets and look back on your spending.'),
  soon('piggy-bank', 'treasury', 'Piggy bank', 'Savings goals', 'Save up for the things you want, one coin at a time.'),

  // The Wellness Room
  soon('medicine-cabinet', 'wellness', 'Medicine cabinet', 'Medication log', 'Track what you take and when.'),
  soon('mirror', 'wellness', 'Mirror', 'Mood tracker', 'Check in with how you feel each day.'),
  soon('notebook', 'wellness', 'Notebook', 'Brain dump', 'Empty your head onto the page.'),
  soon('habit-plant', 'wellness', 'Plant', 'Habit and consistency tracker', 'Keep your streaks going and watch it grow.'),

  // The Gym
  soon('dumbbell-rack', 'gym', 'Dumbbell rack', 'Workout logger', 'Log sets, reps and weights.'),
  soon('training-board', 'gym', 'Training board', 'Workout split', 'Plan which muscles you train on which day.'),
  soon('treadmill', 'gym', 'Treadmill', 'Cardio records', 'Distance, time and pace for every session.'),
  soon('clipboard', 'gym', 'Clipboard', 'Personal records and progress', 'Your personal bests and how far you have come.'),

  // The Workshop
  soon('drawing-tablet', 'workshop', 'Drawing tablet', 'Pixel art editor', 'Draw pixel art right in the browser.'),
  soon('typewriter', 'workshop', 'Typewriter', 'Word count and text utilities', 'Count words and tidy up text.'),
  soon('terminal', 'workshop', 'Computer terminal', 'File converter', 'Convert files from one format to another.'),
  soon('paint-station', 'workshop', 'Paint station', 'Custom themes', 'Repaint the house in your own colours.'),

  // The Arcade
  soon('arcade-cabinet', 'arcade', 'Arcade cabinet', 'Minesweeper', 'Clear the board without hitting a mine.'),
  soon('puzzle-table', 'arcade', 'Puzzle table', 'Sudoku', 'Fill the grid so every row, column and box has 1 to 9.'),
  soon('more-machines', 'arcade', 'More machines', 'Future minigames', 'More machines are on their way.'),
];

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** Lines shown by the lounge wall frame. */
export const QUOTES = [
  'Small steps every day still add up to a long way.',
  'You do not have to be fast. You only have to keep going.',
  'Done is a good place to start from.',
  'Rest is part of the work, not a break from it.',
  'Today is a good day to try one more time.',
  'Progress hides in the boring days. Show up anyway.',
  'Be the kind of busy that makes you proud.',
  'You have handled every hard day so far.',
  'Start from right here. That is enough for today.',
  'A little better than yesterday is plenty.',
  'Make it simple, then make it happen.',
  'Your future self is cheering for you.',
];
