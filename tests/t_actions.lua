return function(S)
  local r = reaper
  local root = assert(S.env("ROOT")) .. "/ReaScripts/"
  local function bounds()
    dofile(root .. "Items/elqueff_Set time selection to selected items.lua")
    return r.GetSet_LoopTimeRange2(0, false, false, 0, 0, false)
  end
  r.GetSet_LoopTimeRange2(0, true, false, 5, 6, false)
  local a,b = bounds()
  S.check("Empty selection preserves time range", a == 5 and b == 6)
  local x,y,z = S.new_track("Left"), S.new_track("Right"), S.new_track("Dual")
  for i,t in ipairs({x,y,z}) do
    local item = r.AddMediaItemToTrack(t)
    r.SetMediaItemInfo_Value(item, "D_POSITION", 9 - i*3)
    r.SetMediaItemInfo_Value(item, "D_LENGTH", 2)
    r.SetMediaItemSelected(item, i ~= 3)
    r.SetTrackSelected(t, i ~= 2)
    r.SetMediaTrackInfo_Value(t, "D_PAN", 0.5)
  end
  a,b = bounds()
  S.check("Range spans selected items across tracks", a == 3 and b == 8)
  r.SetMediaTrackInfo_Value(z, "I_PANMODE", 6)
  r.SetMediaTrackInfo_Value(z, "D_DUALPANL", 0)
  r.SetMediaTrackInfo_Value(z, "D_DUALPANR", 0)
  dofile(root .. "Tracks/elqueff_Reset selected track pans.lua")
  S.check("Selected pan centered", r.GetMediaTrackInfo_Value(x,"D_PAN") == 0)
  S.check("Other track unchanged", r.GetMediaTrackInfo_Value(y,"D_PAN") == 0.5)
  S.check("Dual pan restored", r.GetMediaTrackInfo_Value(z,"D_DUALPANL") == -1
    and r.GetMediaTrackInfo_Value(z,"D_DUALPANR") == 1)
end
