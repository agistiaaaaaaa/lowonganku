import { describe, expect, it } from 'vitest';
import { OTHER_REGION, regionOf } from './lombok-regions';

describe('regionOf', () => {
  it.each([
    ['Mataram (hybrid)', 'Mataram'],
    ['Pujut, Lombok Tengah', 'Pujut'],
    ['Selong, Lombok Timur', 'Selong'],
    ['Selong Belanak, Lombok Tengah', 'Lombok Tengah'],
    ['Masbagik, Lombok Timur', 'Lombok Timur'],
    ['SENGGIGI', 'Senggigi'],
    ['Sumbawa Besar', OTHER_REGION],
    ['Remote', OTHER_REGION],
  ])('%s -> %s', (location, region) => expect(regionOf(location)).toBe(region));
});
