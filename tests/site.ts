// BUG=sort npx playwright test   → runs the whole suite against http://localhost:3000/?bug=sort
export const START_URL = process.env.BUG ? `/?bug=${process.env.BUG}` : '/';
