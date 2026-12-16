-- @description Reset selected track pans
-- @author elqueff
-- @version 1.0
-- @changelog Initial release

local r = reaper
local count = r.CountSelectedTracks(0)
if count == 0 then return end
r.Undo_BeginBlock2(0)
for i = 0, count - 1 do
  local track = r.GetSelectedTrack(0, i)
  if r.GetMediaTrackInfo_Value(track, "I_PANMODE") == 6 then
    r.SetMediaTrackInfo_Value(track, "D_DUALPANL", -1)
    r.SetMediaTrackInfo_Value(track, "D_DUALPANR", 1)
  else
    r.SetMediaTrackInfo_Value(track, "D_PAN", 0)
  end
end
r.UpdateArrange()
r.Undo_EndBlock2(0, "Reset selected track pans", 1)
