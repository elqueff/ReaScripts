-- @description Set time selection to selected items
-- @author elqueff
-- @version 1.0
-- @changelog Initial release

local r = reaper
local count = r.CountSelectedMediaItems(0)
if count == 0 then return end
local first, last = math.huge, -math.huge
for i = 0, count - 1 do
  local item = r.GetSelectedMediaItem(0, i)
  local pos = r.GetMediaItemInfo_Value(item, "D_POSITION")
  first = math.min(first, pos)
  last = math.max(last, pos + r.GetMediaItemInfo_Value(item, "D_LENGTH"))
end
r.GetSet_LoopTimeRange2(0, true, false, first, last, false)
r.UpdateArrange()
