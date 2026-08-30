import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { ConversionResultModal } from '../src/components/conversion/ConversionResultModal';

jest.mock('react-native-vector-icons/Feather', () => 'Feather');
jest.mock('../src/components/common/MotionModal', () => {
  const ReactLib = require('react');
  const { Pressable, View } = require('react-native');

  return {
    MotionModal: ({
      visible,
      children,
      onRequestClose,
      overlayTestID,
      contentTestID,
    }: {
      visible: boolean;
      children?: React.ReactNode;
      onRequestClose?: () => void;
      overlayTestID?: string;
      contentTestID?: string;
    }) =>
      visible
        ? ReactLib.createElement(
            View,
            null,
            ReactLib.createElement(Pressable, {
              testID: overlayTestID,
              onPress: onRequestClose,
            }),
            ReactLib.createElement(View, { testID: contentTestID }, children),
          )
        : null,
  };
});
jest.mock('../src/components/common/PrimaryButton', () => {
  const ReactLib = require('react');
  const { Text } = require('react-native');

  return {
    PrimaryButton: ({ label }: { label: string }) =>
      ReactLib.createElement(Text, { accessibilityLabel: label }, label),
  };
});
jest.mock('../src/components/common/PressableScale', () => {
  const ReactLib = require('react');
  const { Pressable } = require('react-native');
  return {
    PressableScale: (props: object) => ReactLib.createElement(Pressable, props),
  };
});

describe('ConversionResultModal', () => {
  const testI18n = i18next.createInstance();

  beforeAll(async () => {
    await testI18n.use(initReactI18next).init({
      lng: 'en',
      fallbackLng: 'en',
      resources: {
        en: {
          common: {
            result: {
              success: {
                title: 'Reduction Complete',
                subtitle:
                  'Saved {{saved}} ({{percent}}%) across {{count}} images',
              },
              partial: {
                title: '{{successful}} of {{total}} images reduced',
                subtitle: '{{failed}} images failed. Saved {{saved}} so far',
              },
              failure: {
                title: 'Reduction Failed',
                unknown: 'All files failed due to an unknown error.',
              },
              viewImages: 'View Reduced Images',
              retryFailed: 'Retry Failed',
              reduceMore: 'Reduce More Images',
            },
          },
        },
      },
    });
  });

  it('closes when the backdrop is pressed', () => {
    const onClose = jest.fn();
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <ConversionResultModal
            visible
            result={{
              conversionId: 'conversion-1',
              sourceFormat: 'jpeg',
              targetFormat: 'webp',
              startedAt: '2026-08-29T00:00:00.000Z',
              completedAt: '2026-08-29T00:00:01.000Z',
              durationMs: 1000,
              successful: [
                {
                  id: 'image-1',
                  sourceId: 'image-1',
                  uri: 'file:///tmp/reduced.webp',
                  sourceUri: 'file:///tmp/source.jpg',
                  outputUri: 'file:///tmp/reduced.webp',
                  fileName: 'source.jpg',
                  format: 'webp',
                  outputFormat: 'webp',
                  size: 800,
                  originalSize: 1000,
                  outputSize: 800,
                  width: 100,
                  height: 100,
                  quality: 'high',
                  convertedAt: '2026-08-29T00:00:01.000Z',
                  conversionDurationMs: 1000,
                },
              ],
              failed: [],
            }}
            onClose={onClose}
            onViewResults={jest.fn()}
            onRetryFailed={jest.fn()}
          />
        </I18nextProvider>,
      );
    });

    if (!renderer) {
      throw new Error('Expected the result modal to render');
    }

    const overlay = renderer.root.findByProps({
      testID: 'conversion-result-modal-overlay',
    });

    act(() => {
      overlay.props.onPress();
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not offer a quality-comparison action after conversion', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <ConversionResultModal
            visible
            result={{
              conversionId: 'conversion-1',
              sourceFormat: 'jpeg',
              targetFormat: 'webp',
              startedAt: '2026-08-29T00:00:00.000Z',
              completedAt: '2026-08-29T00:00:01.000Z',
              durationMs: 1000,
              successful: [
                {
                  id: 'image-1',
                  sourceId: 'image-1',
                  uri: 'file:///tmp/reduced.webp',
                  sourceUri: 'file:///tmp/source.jpg',
                  outputUri: 'file:///tmp/reduced.webp',
                  fileName: 'source.jpg',
                  format: 'webp',
                  outputFormat: 'webp',
                  size: 800,
                  originalSize: 1000,
                  outputSize: 800,
                  width: 100,
                  height: 100,
                  quality: 'high',
                  convertedAt: '2026-08-29T00:00:01.000Z',
                  conversionDurationMs: 1000,
                },
              ],
              failed: [],
            }}
            onClose={jest.fn()}
            onViewResults={jest.fn()}
            onRetryFailed={jest.fn()}
          />
        </I18nextProvider>,
      );
    });

    if (!renderer) {
      throw new Error('Expected the result modal to render');
    }

    expect(
      renderer.root.findAllByProps({ accessibilityLabel: 'Compare Quality' }),
    ).toHaveLength(0);
  });

  it('does not render until a conversion result exists', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <ConversionResultModal
            visible
            onClose={jest.fn()}
            onViewResults={jest.fn()}
            onRetryFailed={jest.fn()}
          />
        </I18nextProvider>,
      );
    });

    if (!renderer) {
      throw new Error('Expected the result modal to render');
    }

    expect(renderer.toJSON()).toBeNull();
  });

  it('allows failed files to be retried after a partial conversion', () => {
    let renderer: TestRenderer.ReactTestRenderer | undefined;

    act(() => {
      renderer = TestRenderer.create(
        <I18nextProvider i18n={testI18n}>
          <ConversionResultModal
            visible
            result={{
              conversionId: 'conversion-1',
              sourceFormat: 'jpeg',
              targetFormat: 'webp',
              startedAt: '2026-08-29T00:00:00.000Z',
              completedAt: '2026-08-29T00:00:01.000Z',
              durationMs: 1000,
              successful: [
                {
                  id: 'image-1',
                  sourceId: 'image-1',
                  uri: 'file:///tmp/reduced.webp',
                  sourceUri: 'file:///tmp/source.jpg',
                  outputUri: 'file:///tmp/reduced.webp',
                  fileName: 'source.jpg',
                  format: 'webp',
                  outputFormat: 'webp',
                  size: 800,
                  originalSize: 1000,
                  outputSize: 800,
                  width: 100,
                  height: 100,
                  quality: 'high',
                  convertedAt: '2026-08-29T00:00:01.000Z',
                  conversionDurationMs: 1000,
                },
              ],
              failed: [
                {
                  id: 'failure-1',
                  sourceId: 'image-2',
                  fileName: 'unreadable.jpg',
                  reason: 'Unreadable file',
                },
              ],
            }}
            onClose={jest.fn()}
            onViewResults={jest.fn()}
            onRetryFailed={jest.fn()}
          />
        </I18nextProvider>,
      );
    });

    if (!renderer) {
      throw new Error('Expected the result modal to render');
    }

    expect(
      renderer.root.findAllByProps({ accessibilityLabel: 'Retry Failed' }),
    ).not.toHaveLength(0);
  });
});
