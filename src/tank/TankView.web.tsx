// Web（確かめる用）では、先に CanvasKit（Skia の WebAssembly）を読みこんでから描く
import type { ComponentProps } from 'react';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import type TankCanvas from './TankCanvas';
export type { TankHandle, TapKind } from './TankCanvas';

export default function TankView(props: ComponentProps<typeof TankCanvas>) {
  return <WithSkiaWeb getComponent={() => import('./TankCanvas')} componentProps={props} opts={{ locateFile: (f: string) => `/${f}` }} />;
}
