// ドット絵を、ぼかさずに（最近傍で）拡大して見せる小さな部品
import { useMemo } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Canvas, FilterMode, Image, MipmapMode } from '@shopify/react-native-skia';
import type { Buf } from './buf';
import { bufToImage } from '../tank/images';

export type PixelViewProps = { make: () => Buf; width: number; height: number; cacheKey: string; style?: StyleProp<ViewStyle> };

export default function PixelCanvas({ make, width, height, cacheKey, style }: PixelViewProps) {
  // cacheKey が変わったときだけ描き直す
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const img = useMemo(() => bufToImage(make()), [cacheKey]);
  return (
    <Canvas style={StyleSheet.flatten([{ width, height }, style])}>
      <Image image={img} x={0} y={0} width={width} height={height} fit="fill" sampling={{ filter: FilterMode.Nearest, mipmap: MipmapMode.None }} />
    </Canvas>
  );
}
