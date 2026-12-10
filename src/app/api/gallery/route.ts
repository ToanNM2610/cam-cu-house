import { NextRequest } from 'next/server';
import {
  GET as getSpatialPlates,
  POST as postSpatialPlate,
  PATCH as patchSpatialPlate,
  DELETE as deleteSpatialPlate,
} from '../spatial-plates/route';

export const dynamic = 'force-dynamic';

export async function GET() {
  return getSpatialPlates();
}

export async function POST(req: NextRequest) {
  return postSpatialPlate(req);
}

export async function PATCH(req: NextRequest) {
  return patchSpatialPlate(req);
}

export async function DELETE(req: NextRequest) {
  return deleteSpatialPlate(req);
}
