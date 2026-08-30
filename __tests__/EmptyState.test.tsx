import React from 'react';
import { StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { EmptyState } from '../src/components/common/EmptyState';

jest.mock('react-native-vector-icons/Feather', () => 'Feather');

jest.mock('../src/components/common/PrimaryButton', () => {
  const ReactModule = require('react');
  const { View: NativeView } = require('react-native');

  return {
    PrimaryButton: ({ style }: { style?: object }) =>
      ReactModule.createElement(NativeView, {
        testID: 'empty-state-cta',
        style,
      }),
  };
});

describe('EmptyState', () => {
  it('centers its fixed-width call to action', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <EmptyState
          icon="clock"
          title="History is empty"
          ctaLabel="Reduce photos"
          onPressCta={jest.fn()}
        />,
      );
    });

    const cta = renderer!.root.findByProps({ testID: 'empty-state-cta' });
    expect(StyleSheet.flatten(cta.props.style)).toEqual(
      expect.objectContaining({ alignSelf: 'center', width: 220 }),
    );
  });
});
