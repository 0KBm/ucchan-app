// Web（確かめる用）：CanvasKit を読みこんでから描く。中身は PixelCanvas（同じ名前を import すると、この .web ファイル自身を読んでしまう）
import { View } from 'react-native';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import type { PixelViewProps } from './PixelCanvas';

export default function PixelViewWeb(props: PixelViewProps) {
  return (
    <WithSkiaWeb
      getComponent={() => import('./PixelCanvas')}
      componentProps={props}
      opts={{ locateFile: (f: string) => `/${f}` }}
      fallback={<View style={[{ width: props.width, height: props.height }, props.style]} />}
    />
  );
}
