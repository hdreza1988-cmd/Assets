import { EquipmentRarity, PresetEquipment, PresetWeapon } from '../types/character';
import { drawWeaponIcon } from './renderer';

export function drawRarityCrestCanvas(ctx: CanvasRenderingContext2D, rarity: EquipmentRarity) {
  ctx.save();
  if (rarity === 'common') {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(20, 20, 17, 0, Math.PI * 2);
    ctx.stroke();
  } else if (rarity === 'uncommon') {
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(5, 12); ctx.quadraticCurveTo(5, 5, 12, 5);
    ctx.moveTo(28, 5); ctx.quadraticCurveTo(35, 5, 35, 12);
    ctx.moveTo(5, 28); ctx.quadraticCurveTo(5, 35, 12, 35);
    ctx.moveTo(28, 35); ctx.quadraticCurveTo(35, 35, 35, 28);
    ctx.stroke();
  } else if (rarity === 'rare') {
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.moveTo(20, 2); ctx.lineTo(38, 20); ctx.lineTo(20, 38); ctx.lineTo(2, 20);
    ctx.closePath();
    ctx.stroke();
  } else if (rarity === 'epic') {
    ctx.strokeStyle = '#9333EA';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.arc(20, 20, 17.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(20, 20, 14.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (rarity === 'legendary') {
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.3;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    const pts = [[12, 3], [28, 3], [37, 12], [37, 28], [28, 37], [12, 37], [3, 28], [3, 12]];
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath(); ctx.arc(20, 3, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, 37, 1.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.88;
    ctx.beginPath(); ctx.arc(20, 20, 17.5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.arc(20, 20, 14.5, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#E11D48';
    const drawRay = (pts: number[][]) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
    };
    drawRay([[20, 1], [21.6, 5.4], [20, 4.3], [18.4, 5.4]]);
    drawRay([[20, 39], [21.6, 34.6], [20, 35.7], [18.4, 34.6]]);
    drawRay([[1, 20], [5.4, 18.4], [4.3, 20], [5.4, 21.6]]);
    drawRay([[39, 20], [34.6, 18.4], [35.7, 20], [34.6, 21.6]]);
  }
  ctx.restore();
}

export function drawEquipmentIconCanvas(
  ctx: CanvasRenderingContext2D,
  size: number,
  item: PresetEquipment
) {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const scale = size / 40;
  ctx.scale(scale, scale);

  drawRarityCrestCanvas(ctx, item.rarity);
  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;

  ctx.strokeStyle = '#1E2233';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (item.slot === 'hat') {
    ctx.fillStyle = p;
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.arc(20, 21, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = s;
    ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(11.5, 18); ctx.quadraticCurveTo(20, 11, 28.5, 18); ctx.stroke();
    ctx.fillStyle = a;
    ctx.strokeStyle = '#1E2233';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(20, 14.5, 3.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (item.slot === 'shirt') {
    ctx.fillStyle = p;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(12.5, 10.5); ctx.lineTo(8.5, 16); ctx.lineTo(12, 18.5);
    ctx.lineTo(13.5, 16.8); ctx.lineTo(13.5, 30); ctx.lineTo(26.5, 30);
    ctx.lineTo(26.5, 16.8); ctx.lineTo(28, 18.5); ctx.lineTo(31.5, 16);
    ctx.lineTo(27.5, 10.5); ctx.lineTo(23, 12.2);
    ctx.quadraticCurveTo(20, 14, 17, 12.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = s;
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(16, 12.2); ctx.lineTo(20, 20); ctx.lineTo(24, 12.2); ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(20, 21, 2.1, 0, Math.PI * 2); ctx.fill();
  } else if (item.slot === 'gloves') {
    const drawRRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      ctx.stroke();
    };
    ctx.fillStyle = p;
    ctx.lineWidth = 1.5;
    drawRRect(9.5, 13, 8.5, 13.5, 3.8);
    drawRRect(22, 13, 8.5, 13.5, 3.8);
    ctx.fillStyle = s;
    ctx.lineWidth = 1.1;
    drawRRect(9, 21.5, 9.5, 4.8, 2);
    drawRRect(21.5, 21.5, 9.5, 4.8, 2);
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(13.8, 17.2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26.2, 17.2, 1.5, 0, Math.PI * 2); ctx.fill();
  } else if (item.slot === 'pants') {
    ctx.fillStyle = p;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(12.5, 10.5); ctx.lineTo(27.5, 10.5); ctx.lineTo(29.5, 30);
    ctx.lineTo(21.8, 30); ctx.lineTo(20, 19); ctx.lineTo(18.2, 30); ctx.lineTo(10.5, 30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = s;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(12, 9.5, 16, 3.8, 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(20, 11.4, 1.4, 0, Math.PI * 2); ctx.fill();
  } else if (item.slot === 'shoes') {
    ctx.fillStyle = p;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(9.5, 14); ctx.lineTo(17, 14); ctx.lineTo(18, 22);
    ctx.lineTo(27.5, 23.8); ctx.quadraticCurveTo(31, 24.8, 31, 27.5);
    ctx.lineTo(9.5, 27.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = s;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(9, 13, 8.5, 3.8, 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(13.2, 24.2, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function renderWeaponIconCanvas(weapon: PresetWeapon, iconSize = 128): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = iconSize;
  canvas.height = iconSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawWeaponIcon(ctx, iconSize, iconSize, {
      weaponStyle: weapon.shape,
      weaponMod: weapon.mod,
      bodyColor: weapon.bodyColor,
      trimColor: weapon.trimColor,
      energyColor: weapon.energyColor,
    });
  }
  return canvas;
}

export function renderEquipmentIconCanvas(item: PresetEquipment, iconSize = 128): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = iconSize;
  canvas.height = iconSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawEquipmentIconCanvas(ctx, iconSize, item);
  }
  return canvas;
}
