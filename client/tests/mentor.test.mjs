import test from 'node:test';
import assert from 'node:assert/strict';
import { isMentorGreeting, canSendMentorMessage } from '../src/utils/mentor.js';

test('greetings stay sendable during provider cooldown', () => {
  for (const message of ['hi', 'Hii!', 'hello 👋', 'hey bro', 'hi bhai', 'Namaste', 'Good morning, PulseMentor!']) {
    assert.equal(isMentorGreeting(message), true, message);
    assert.equal(canSendMentorMessage(message, false, 60_000, 1000), true, message);
  }
});

test('greeting prefixes do not bypass cooldown for real questions', () => {
  for (const message of ['Hi, explain SQL joins', 'Hello, help me with Python', 'history of SQL']) {
    assert.equal(isMentorGreeting(message), false, message);
    assert.equal(canSendMentorMessage(message, false, 60_000, 1000), false, message);
    assert.equal(canSendMentorMessage(message, false, 500, 1000), true, message);
  }
});

test('empty messages and duplicate in-flight sends are blocked', () => {
  assert.equal(canSendMentorMessage('  ', false, 0, 1000), false);
  assert.equal(canSendMentorMessage('hi', true, 0, 1000), false);
});
