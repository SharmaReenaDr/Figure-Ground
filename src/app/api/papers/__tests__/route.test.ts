import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET, PATCH } from "../[id]/route";

const mockSelect = vi.fn();
const mockUpdateSetWhere = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => Promise.resolve(mockSelect()),
      }),
    }),
    update: () => ({
      set: () => ({
        where: () => Promise.resolve(mockUpdateSetWhere()),
      }),
    }),
  },
}));

describe("GET /api/papers/[id]", () => {
  beforeEach(() => {
    mockSelect.mockReset();
  });

  it("returns 404 when paper not found", async () => {
    mockSelect.mockReturnValue([]);
    const res = await GET(new NextRequest("http://localhost/api/papers/any-id"), {
      params: Promise.resolve({ id: "any-id" }),
    });
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toBe("Paper not found");
  });

  it("returns visual_preset_id when set", async () => {
    mockSelect.mockReturnValue([
      {
        id: "paper-1",
        title: "Test",
        visualPresetId: "minimal",
        traceId: null,
        status: "parsed",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    const res = await GET(new NextRequest("http://localhost/api/papers/paper-1"), {
      params: Promise.resolve({ id: "paper-1" }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.visual_preset_id).toBe("minimal");
  });

  it("returns paper without visual_preset_id when null", async () => {
    mockSelect.mockReturnValue([
      {
        id: "paper-2",
        title: "Other",
        visualPresetId: null,
        traceId: null,
        status: "parsed",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    const res = await GET(new NextRequest("http://localhost/api/papers/paper-2"), {
      params: Promise.resolve({ id: "paper-2" }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.id).toBe("paper-2");
    expect(json.visual_preset_id).toBeUndefined();
  });
});

describe("PATCH /api/papers/[id]", () => {
  const paperId = "patch-test-id";

  beforeEach(() => {
    mockSelect.mockReset();
    mockUpdateSetWhere.mockReset();
  });

  it("returns 404 when paper not found", async () => {
    mockSelect.mockReturnValue([]).mockReturnValueOnce([]);
    const res = await PATCH(
      new NextRequest("http://localhost/api/papers/x", {
        method: "PATCH",
        body: JSON.stringify({ visual_preset_id: "minimal" }),
      }),
      { params: Promise.resolve({ id: "x" }) }
    );
    expect(res.status).toBe(404);
  });

  it("updates paper with visual_preset_id and GET returns the same preset", async () => {
    const updatedRow = {
      id: paperId,
      visualPresetId: "minimal",
      updatedAt: new Date(),
    };
    mockSelect
      .mockReturnValueOnce([{ id: paperId, visualPresetId: null }])
      .mockReturnValueOnce([updatedRow]);
    mockUpdateSetWhere.mockResolvedValue(undefined);

    const patchRes = await PATCH(
      new NextRequest("http://localhost/api/papers/" + paperId, {
        method: "PATCH",
        body: JSON.stringify({ visual_preset_id: "minimal" }),
      }),
      { params: Promise.resolve({ id: paperId }) }
    );
    expect(patchRes.status).toBe(200);
    const patchJson = await patchRes.json();
    expect(patchJson.visual_preset_id).toBe("minimal");
    expect(patchJson.id).toBe(paperId);

    mockSelect.mockReturnValue([updatedRow]);
    const getRes = await GET(new NextRequest("http://localhost/api/papers/" + paperId), {
      params: Promise.resolve({ id: paperId }),
    });
    expect(getRes.status).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.visual_preset_id).toBe("minimal");
  });

  it("returns 400 for invalid JSON", async () => {
    mockSelect.mockReturnValue([{ id: paperId }]);
    const res = await PATCH(
      new NextRequest("http://localhost/api/papers/" + paperId, {
        method: "PATCH",
        body: "not json",
      }),
      { params: Promise.resolve({ id: paperId }) }
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Invalid JSON");
  });
});
