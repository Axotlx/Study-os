import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules starts with default-deny safety net and rules_version 2', () => {
  assert.match(rulesText, /^rules_version = '2';/m);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules covers all blueprint collections and enforces Eight Pillars', () => {
  const requiredMatches = [
    'match /users/{userId}',
    'match /subjects/{subjectId}',
    'match /tasks/{taskId}',
    'match /focusSessions/{sessionId}',
    'match /exams/{examId}',
  ];
  for (const block of requiredMatches) {
    assert.ok(rulesText.includes(block), `Missing match block: ${block}`);
  }

  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesText.includes('isValidUserPreferences(incoming(), userId)'));
  assert.ok(rulesText.includes('isValidSubject(incoming(), userId)'));
  assert.ok(rulesText.includes('isValidStudyTask(incoming(), userId)'));
  assert.ok(rulesText.includes('isValidFocusSession(incoming(), userId)'));
  assert.ok(rulesText.includes('isValidExam(incoming(), userId)'));
  assert.ok(rulesText.includes('existsAfter(/databases/$(database)/documents/users/$(userId)/subjects/$(incoming().subjectId))'));
  assert.ok(rulesText.includes('allow list: if false;'));
  assert.ok(rulesText.includes('existing().ownerId == request.auth.uid'));
  assert.ok(!rulesText.includes('allow read: if isSignedIn();'));
  assert.ok(rulesText.includes("'aurora'"));
  assert.ok(rulesText.includes("'tangerine'"));
  assert.ok(rulesText.includes("'cerise'"));
  assert.ok(rulesText.includes("'espresso'"));
  assert.ok(rulesText.includes("'cobalt'"));
  assert.ok(rulesText.includes("'contrast-dark'"));
  assert.ok(rulesText.includes("'rosewood'"));
  assert.ok(rulesText.includes("'gamificationEnabled'"));
  assert.ok(rulesText.includes("data.mode in ['focus', 'break', 'longBreak']"));
});
