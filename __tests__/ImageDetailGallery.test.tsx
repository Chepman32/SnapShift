import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { ImageDetailModal } from '../src/components/conversion/ImageDetailModal';
import type { SelectedImage } from '../src/types/image';

jest.mock('react-native-vector-icons/Feather', () => 'Feather');
jest.mock('../src/components/common/MotionModal', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    MotionModal: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
      visible ? ReactLib.createElement(View, null, children) : null,
  };
});
jest.mock('../src/components/common/PressableScale', () => {
  const ReactLib = require('react');
  const { Pressable } = require('react-native');
  return {
    PressableScale: (props: object) => ReactLib.createElement(Pressable, props),
  };
});

const image = (id: string): SelectedImage => ({
  id,
  uri: `file:///${id}.webp`,
  sourceUri: `file:///${id}.webp`,
  fileName: `${id}.webp`,
  format: 'webp',
  size: 100,
  width: 10,
  height: 10,
});

describe('ImageDetailModal gallery', () => {
  const testI18n = i18next.createInstance();

  beforeAll(async () => {
    await testI18n.use(initReactI18next).init({
      lng: 'en',
      resources: {
        en: {
          common: {
            image: {
              reduceAgain: 'Reduce Again',
              counter: '{{current}} of {{total}}',
              close: 'Close image viewer',
              share: 'Share image',
              previous: 'Previous image',
              next: 'Next image',
              delete: 'Delete image',
            },
          },
        },
      },
    });
  });

  it('navigates through the complete output set', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <ImageDetailModal
            images={[image('first'), image('second')]}
            visible
            onClose={jest.fn()}
            onReduceAgain={jest.fn()}
          />
        </I18nextProvider>,
      );
    });

    expect(renderer!.root.findByProps({ accessibilityLabel: '1 of 2' })).toBeTruthy();

    const next = renderer!.root.findByProps({ accessibilityLabel: 'Next image' });
    act(() => next.props.onPress());

    expect(renderer!.root.findByProps({ accessibilityLabel: '2 of 2' })).toBeTruthy();
    expect(renderer!.root.findByProps({ accessibilityLabel: 'second.webp' })).toBeTruthy();
  });
});
