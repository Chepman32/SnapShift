import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { UndoSnackbar } from '../src/components/common/UndoSnackbar';

jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    FadeInUp: { duration: () => ({ reduceMotion: () => undefined }) },
    FadeOutDown: { duration: () => ({ reduceMotion: () => undefined }) },
    ReduceMotion: { System: 'system' },
  };
});
jest.mock('../src/components/common/PressableScale', () => {
  const ReactLib = require('react');
  const { Pressable } = require('react-native');
  return {
    PressableScale: (props: object) => ReactLib.createElement(Pressable, props),
  };
});

describe('UndoSnackbar', () => {
  it('restores the optimistic action when Undo is pressed', () => {
    const onUndo = jest.fn();
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <UndoSnackbar message="Batch deleted" undoLabel="Undo" onUndo={onUndo} />,
      );
    });

    const undo = renderer!.root.findByProps({ accessibilityLabel: 'Undo' });
    act(() => undo.props.onPress());
    expect(onUndo).toHaveBeenCalledTimes(1);
  });
});
