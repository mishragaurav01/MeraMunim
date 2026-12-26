import { describe, expect, it } from 'vitest';
import { parseSpokenUdhaar } from '../voice-parse';

describe('parseSpokenUdhaar', () => {
  it('extracts name and amount from simple Hindi speech', () => {
    expect(parseSpokenUdhaar('रमेश 500')).toEqual({
      name: 'रमेश',
      amount: 500,
      type: undefined,
    });
  });

  it('detects gave udhaar from Hindi phrase', () => {
    expect(parseSpokenUdhaar('सुरेश का 1,200 उधार')).toEqual({
      name: 'सुरेश',
      amount: 1200,
      type: 'gave',
    });
  });

  it('detects got payment from Hindi phrase', () => {
    expect(parseSpokenUdhaar('महेश से 500 मिले')).toEqual({
      name: 'महेश',
      amount: 500,
      type: 'got',
    });
  });
});
